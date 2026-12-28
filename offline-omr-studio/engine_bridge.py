"""
In-process bridge to the proven OpenCV OMR engine (backend/scripts/omr_scanner.py).
Handles:
- Direct in-process scanning (zero subprocess overhead per sheet)
- Both JEE_75 and BOARD_OBJECTIVE_125 templates
- Multi-page PDF auto-split (via PyMuPDF / fitz)
- ZIP archive auto-extraction
"""

import base64
import importlib.util
import io
import os
import re
import sys
import threading
import uuid
import zipfile
from typing import Any, Dict, List, Optional, Tuple

from database import PREVIEWS_DIR, UPLOADS_DIR, get_student_lookup_map, normalize_id, score_answers_against_key

_OMR_MODULE = None
_OMR_LOAD_LOCK = threading.Lock()


def _locate_omr_scanner() -> str:
    candidates: List[str] = []
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        candidates.append(os.path.join(sys._MEIPASS, "omr_scanner.py"))
        candidates.append(os.path.join(os.path.dirname(sys.executable), "omr_scanner.py"))
    here = os.path.dirname(os.path.abspath(__file__))
    candidates.append(os.path.join(here, "omr_scanner.py"))
    candidates.append(os.path.abspath(os.path.join(here, "..", "backend", "scripts", "omr_scanner.py")))
    for path in candidates:
        if os.path.isfile(path):
            return path
    raise FileNotFoundError(
        "Could not locate omr_scanner.py. Expected it beside app.py or at ../backend/scripts/omr_scanner.py."
    )


def get_omr_module():
    global _OMR_MODULE
    if _OMR_MODULE is not None:
        return _OMR_MODULE
    with _OMR_LOAD_LOCK:
        if _OMR_MODULE is not None:
            return _OMR_MODULE
        scanner_path = _locate_omr_scanner()
        spec = importlib.util.spec_from_file_location("jy_omr_scanner_engine", scanner_path)
        if spec is None or spec.loader is None:
            raise RuntimeError(f"Failed to load OMR engine from {scanner_path}")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        _OMR_MODULE = mod
        return mod


def _natural_sort_key(name: str):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", str(name or ""))]


def extract_sheet_images_from_upload(filename: str, raw_bytes: bytes) -> List[Tuple[str, str]]:
    """
    Returns list of (display_name, temp_image_path) for any uploaded:
    - Single image (.jpg/.jpeg/.png/.webp/.bmp)
    - Multi-page PDF (.pdf) via PyMuPDF
    - ZIP archive (.zip) containing images
    """
    ext = os.path.splitext(filename)[1].lower()
    out: List[Tuple[str, str]] = []

    if ext in (".jpg", ".jpeg", ".png", ".webp", ".bmp"):
        temp_path = os.path.join(UPLOADS_DIR, f"{uuid.uuid4().hex}{ext}")
        with open(temp_path, "wb") as f:
            f.write(raw_bytes)
        out.append((filename, temp_path))
        return out

    if ext == ".pdf":
        try:
            import fitz  # PyMuPDF
        except ImportError as exc:
            raise RuntimeError("PDF support requires PyMuPDF (pip install PyMuPDF).") from exc
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        try:
            stem = os.path.splitext(os.path.basename(filename))[0]
            for idx in range(len(doc)):
                page = doc[idx]
                pix = page.get_pixmap(dpi=180, alpha=False)
                temp_path = os.path.join(UPLOADS_DIR, f"{uuid.uuid4().hex}_p{idx + 1}.jpg")
                pix.save(temp_path)
                out.append((f"{stem}_page_{idx + 1:03d}.jpg", temp_path))
        finally:
            doc.close()
        return out

    if ext == ".zip":
        with zipfile.ZipFile(io.BytesIO(raw_bytes), "r") as zf:
            names = sorted(
                [
                    n
                    for n in zf.namelist()
                    if not n.endswith("/")
                    and not os.path.basename(n).startswith("._")
                    and os.path.splitext(n)[1].lower() in (".jpg", ".jpeg", ".png", ".webp", ".bmp")
                ],
                key=_natural_sort_key,
            )
            for member in names:
                m_ext = os.path.splitext(member)[1].lower()
                temp_path = os.path.join(UPLOADS_DIR, f"{uuid.uuid4().hex}{m_ext}")
                with open(temp_path, "wb") as f:
                    f.write(zf.read(member))
                out.append((os.path.basename(member), temp_path))
        return out

    raise ValueError(f"Unsupported file format: {ext or 'unknown'}")


def _smart_match_student(detected_id: str, student_map: Dict[str, Dict[str, Any]]):
    if not detected_id:
        return None
    norm = normalize_id(detected_id)
    if not norm:
        return None
    if norm in student_map:
        return student_map[norm]
    # Also allow suffix match on trailing 4 digits when prefix differs slightly (e.g., JY26-9023 vs 9023)
    digits = "".join(ch for ch in norm if ch.isdigit())
    if len(digits) >= 4:
        tail4 = digits[-4:]
        matches = [s for k, s in student_map.items() if k.endswith(tail4)]
        if len(matches) == 1:
            return matches[0]
    return None


def scan_single_sheet(
    image_path: str,
    display_name: str,
    exam: Dict[str, Any],
    student_map: Optional[Dict[str, Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Runs the proven OpenCV OMR engine in-process on one image path.
    Deletes the temporary input image afterward and writes the annotated JPEG preview to PREVIEWS_DIR.
    """
    try:
        mod = get_omr_module()
        t_type = exam["template_type"]
        key_dict = exam["answer_key"] or {}
        pos = float(exam["positive_marks"])
        neg = float(exam["negative_marks"])

        if t_type == "BOARD_OBJECTIVE_125":
            raw_res = mod.process_board_objective_125(image_path, key_dict, pos, neg)
        else:
            raw_res = mod.process_omr(image_path, key_dict, pos, neg)

        if not isinstance(raw_res, dict) or raw_res.get("error"):
            err = raw_res.get("error", "Unknown OMR processing error") if isinstance(raw_res, dict) else "Invalid OMR result"
            return {"success": False, "source_file": display_name, "error": err}

        # Persist annotated preview image to disk (instead of bloating SQLite with base64)
        preview_filename = ""
        b64_img = raw_res.get("processed_image") or ""
        if b64_img:
            preview_filename = f"{uuid.uuid4().hex}.jpg"
            with open(os.path.join(PREVIEWS_DIR, preview_filename), "wb") as f:
                f.write(base64.b64decode(b64_img))

        detected_id = str(raw_res.get("student_id") or "").strip()
        s_map = student_map if student_map is not None else get_student_lookup_map()
        matched = _smart_match_student(detected_id, s_map)

        answers = raw_res.get("answers") or {}
        scored = score_answers_against_key(
            answers=answers,
            answer_key=key_dict,
            template_type=t_type,
            positive_marks=pos,
            negative_marks=neg,
        )

        return {
            "success": True,
            "exam_id": exam["id"],
            "source_file": display_name,
            "detected_id": detected_id,
            "matched_student_id": matched["student_id"] if matched else None,
            "student_name": matched["name"] if matched else "",
            "class_name": matched["class_name"] if matched else "",
            "section": matched["section"] if matched else "",
            "template_type": t_type,
            "answers": answers,
            "ambiguous_questions": raw_res.get("ambiguous_questions") or [],
            "subject_marks": scored["subject_marks"],
            "total_marks": scored["total_marks"],
            "max_marks": scored["max_marks"],
            "correct_count": scored["correct_count"],
            "wrong_count": scored["wrong_count"],
            "multiple_count": scored["multiple_count"],
            "unattempted_count": scored["unattempted_count"],
            "corner_aligned": bool(raw_res.get("corner_aligned")),
            "id_confident": bool(raw_res.get("id_confident")),
            "preview_file": preview_filename,
        }
    finally:
        if image_path and os.path.isfile(image_path):
            try:
                os.remove(image_path)
            except OSError:
                pass
