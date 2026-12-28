"""
JY OMR Studio - 100% Offline Windows Desktop Application
--------------------------------------------------------
Zero internet required. Zero cloud sync. Zero external CDN dependencies.
- Local SQLite database (./data/jy_omr_studio.db)
- In-process OpenCV OMR engine (JEE_75 + BOARD_OBJECTIVE_125)
- Multi-page PDF & ZIP auto-extraction
- Native desktop window via pywebview (Edge WebView2 on Windows 10/11)
  with graceful browser fallback when pywebview is not installed.
"""

import base64
import csv
import io
import json
import mimetypes
import os
import re
import socket
import sys
import threading
import urllib.parse
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, List, Tuple

from database import (
    DB_PATH,
    PREVIEWS_DIR,
    UPLOADS_DIR,
    bulk_upsert_students,
    clear_all_students,
    clear_exam_results,
    compute_item_analysis,
    create_exam,
    delete_exam,
    delete_result,
    delete_student,
    get_exam,
    get_student_lookup_map,
    get_template_subjects,
    get_total_questions,
    init_db,
    list_exams,
    list_results,
    list_students,
    save_result,
    update_exam,
    update_result,
    upsert_student,
)
from engine_bridge import extract_sheet_images_from_upload, get_omr_module, scan_single_sheet

APP_VERSION = "1.0.0"

# Registry of prepared temp sheet paths keyed by token for smooth client-side progress + Stop
_TOKENS_LOCK = threading.Lock()
_PENDING_TOKENS: Dict[str, Tuple[str, str]] = {}  # token -> (display_name, temp_path)


def _get_ui_dir() -> str:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return os.path.join(sys._MEIPASS, "ui")
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "ui")


def _find_free_port(preferred: int = 18765) -> int:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(("127.0.0.1", preferred))
            return preferred
    except OSError:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.bind(("127.0.0.1", 0))
            return int(s.getsockname()[1])


def _parse_key_rows_to_dict(rows: List[List[Any]], template_type: str) -> Dict[str, str]:
    total_q = get_total_questions(template_type)
    subjects = get_template_subjects(template_type)
    subj_offset = {}
    for key_name, label, start_q, _end_q in subjects:
        subj_offset[key_name] = start_q - 1
        subj_offset[label.lower()] = start_q - 1
    # Common aliases
    subj_offset.update(
        {
            "math": 0,
            "mathematics": 0,
            "mat": 0,
            "phy": 25,
            "physics": 25,
            "chem": 50,
            "chemistry": 50,
            "tel": 0,
            "hin": 25,
            "eng": 50,
            "bio": 75,
            "soc": 100,
        }
    )

    out: Dict[str, str] = {}
    for raw_row in rows:
        cells = [str(c or "").strip() for c in raw_row]
        if not any(cells):
            continue
        # 3-col: Subject, Q#, Answer  OR  2-col: Q#, Answer
        if len(cells) >= 3 and cells[2].upper() in ("A", "B", "C", "D"):
            s_name = cells[0].lower()
            q_match = re.search(r"\d+", cells[1])
            ans = cells[2].upper()
            if q_match and s_name in subj_offset:
                q_num = int(q_match.group())
                if 1 <= q_num <= 25:
                    out[str(subj_offset[s_name] + q_num)] = ans
                elif 1 <= q_num <= total_q:
                    out[str(q_num)] = ans
            continue
        if len(cells) >= 2 and cells[1].upper() in ("A", "B", "C", "D"):
            q_match = re.search(r"\d+", cells[0])
            if q_match:
                q_num = int(q_match.group())
                if 1 <= q_num <= total_q:
                    out[str(q_num)] = cells[1].upper()
    return out


def _read_rows_from_upload(filename: str, raw_bytes: bytes) -> List[List[Any]]:
    ext = os.path.splitext(filename)[1].lower()
    if ext in (".xlsx", ".xlsm"):
        import openpyxl

        wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=True, read_only=True)
        try:
            ws = wb.active
            return [list(r) for r in ws.iter_rows(values_only=True)]
        finally:
            wb.close()
    text = raw_bytes.decode("utf-8-sig", errors="replace")
    reader = csv.reader(io.StringIO(text))
    return [row for row in reader]


def _parse_student_rows(rows: List[List[Any]]) -> List[Dict[str, Any]]:
    if not rows:
        return []
    headers = [str(c or "").strip().lower() for c in rows[0]]

    def _find_col(candidates: List[str], fallback: int) -> int:
        for idx, h in enumerate(headers):
            for cand in candidates:
                if cand in h:
                    return idx
        return fallback

    has_header = any(
        k in " ".join(headers) for k in ("roll", "student", "id", "name", "class", "mobile", "phone")
    )
    start_idx = 1 if has_header else 0

    col_id = _find_col(["student id", "student_id", "roll", "admission", "hall", "id"], 0) if has_header else 0
    col_name = _find_col(["student name", "full name", "name"], 1) if has_header else 1
    col_cls = _find_col(["class", "grade"], 2) if has_header else 2
    col_sec = _find_col(["section", "sec"], 3) if has_header else 3
    col_father = _find_col(["father", "parent", "guardian"], 4) if has_header else 4
    col_mobile = _find_col(["mobile", "phone", "contact"], 5) if has_header else 5

    def _cell(row: List[Any], idx: int) -> str:
        if 0 <= idx < len(row) and row[idx] is not None:
            val = row[idx]
            if isinstance(val, float) and val.is_integer():
                return str(int(val))
            return str(val).strip()
        return ""

    records = []
    for row in rows[start_idx:]:
        if not row or not any(str(x or "").strip() for x in row):
            continue
        records.append(
            {
                "student_id": _cell(row, col_id),
                "name": _cell(row, col_name),
                "class_name": _cell(row, col_cls),
                "section": _cell(row, col_sec),
                "father_name": _cell(row, col_father),
                "mobile": _cell(row, col_mobile),
            }
        )
    return records


def _build_excel_report(exam_id: str) -> bytes:
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill

    exam = get_exam(exam_id)
    if not exam:
        raise ValueError("Exam not found")
    results = list_results(exam_id)
    analysis = compute_item_analysis(exam_id)
    subjects = get_template_subjects(exam["template_type"])

    wb = openpyxl.Workbook()
    header_fill = PatternFill(start_color="0E2666", end_color="0E2666", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True, size=11)
    center = Alignment(horizontal="center", vertical="center")

    # Sheet 1: Rank List
    ws = wb.active
    ws.title = "Rank List"
    cols = ["Rank", "Student ID", "Student Name", "Class", "Section"]
    cols += [label for _k, label, _sq, _eq in subjects]
    cols += ["Total", "Max Marks", "% Score", "Correct", "Wrong", "Multiple", "Blank", "Source File"]
    ws.append(cols)
    for col_idx in range(1, len(cols) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = center

    for r in results:
        pct = round((float(r["total_marks"]) / float(r["max_marks"])) * 100.0, 2) if r["max_marks"] else 0
        row_data = [
            r.get("rank", ""),
            r["matched_student_id"] or r["detected_id"] or "UNKNOWN",
            r["student_name"] or "Unmatched",
            r["class_name"],
            r["section"],
        ]
        for k, _label, _sq, _eq in subjects:
            row_data.append(r["subject_marks"].get(k, 0))
        row_data += [
            r["total_marks"],
            r["max_marks"],
            pct,
            r["correct_count"],
            r["wrong_count"],
            r["multiple_count"],
            r["unattempted_count"],
            r["source_file"],
        ]
        ws.append(row_data)

    for col in ws.columns:
        max_len = max(len(str(c.value or "")) for c in col)
        ws.column_dimensions[col[0].column_letter].width = min(max(max_len + 3, 10), 32)

    # Sheet 2: Summary
    ws2 = wb.create_sheet("Exam Summary")
    summ = analysis["summary"]
    ws2.append(["Metric", "Value"])
    ws2.cell(row=1, column=1).fill = header_fill
    ws2.cell(row=1, column=1).font = header_font
    ws2.cell(row=1, column=2).fill = header_fill
    ws2.cell(row=1, column=2).font = header_font
    for k, v in [
        ("Exam Name", exam["name"]),
        ("Exam Date", exam["exam_date"]),
        ("Template", exam["template_type"]),
        ("Total Questions", exam["total_questions"]),
        ("Marks / Question", exam["positive_marks"]),
        ("Negative / Question", exam["negative_marks"]),
        ("Max Marks", summ.get("max_marks", 0)),
        ("Total Scanned", summ.get("total_students", 0)),
        ("Matched Students", summ.get("matched_count", 0)),
        ("Unmatched Sheets", summ.get("unmatched_count", 0)),
        ("Average Score", summ.get("average_score", 0)),
        ("Highest Score", summ.get("highest_score", 0)),
        ("Lowest Score", summ.get("lowest_score", 0)),
    ]:
        ws2.append([k, v])
    for label, avg in summ.get("subject_averages", {}).items():
        ws2.append([f"Average - {label}", avg])
    ws2.column_dimensions["A"].width = 28
    ws2.column_dimensions["B"].width = 28

    # Sheet 3: Item Analysis
    ws3 = wb.create_sheet("Item Analysis")
    ia_cols = ["Q#", "Subject", "Key", "Correct", "Wrong", "Blank", "Accuracy %", "A", "B", "C", "D", "Multiple"]
    ws3.append(ia_cols)
    for col_idx in range(1, len(ia_cols) + 1):
        cell = ws3.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = center
    for q in analysis["questions"]:
        d = q["distribution"]
        ws3.append(
            [
                q["q"],
                q["subject"],
                q["correct_option"],
                q["correct_count"],
                q["wrong_count"],
                q["blank_count"],
                q["accuracy"],
                d["A"],
                d["B"],
                d["C"],
                d["D"],
                d["MULTIPLE"],
            ]
        )
    for col in ws3.columns:
        ws3.column_dimensions[col[0].column_letter].width = 13

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _build_csv_report(exam_id: str) -> bytes:
    exam = get_exam(exam_id)
    if not exam:
        raise ValueError("Exam not found")
    results = list_results(exam_id)
    subjects = get_template_subjects(exam["template_type"])
    out = io.StringIO()
    writer = csv.writer(out)
    headers = ["Rank", "Student ID", "Student Name", "Class", "Section"]
    headers += [label for _k, label, _sq, _eq in subjects]
    headers += ["Total", "Max Marks", "Correct", "Wrong", "Multiple", "Blank", "Source File"]
    writer.writerow(headers)
    for r in results:
        row = [
            r.get("rank", ""),
            r["matched_student_id"] or r["detected_id"] or "UNKNOWN",
            r["student_name"] or "Unmatched",
            r["class_name"],
            r["section"],
        ]
        for k, _label, _sq, _eq in subjects:
            row.append(r["subject_marks"].get(k, 0))
        row += [
            r["total_marks"],
            r["max_marks"],
            r["correct_count"],
            r["wrong_count"],
            r["multiple_count"],
            r["unattempted_count"],
            r["source_file"],
        ]
        writer.writerow(row)
    return out.getvalue().encode("utf-8-sig")


class OMRStudioHandler(BaseHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        return  # Keep console clean

    def _send_json(self, data: Any, status: int = 200) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _send_bytes(self, data: bytes, content_type: str, download_name: str = "") -> None:
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        if download_name:
            self.send_header("Content-Disposition", f'attachment; filename="{download_name}"')
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def _read_json(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        try:
            if path == "/api/health":
                scanner_ok = True
                scanner_err = ""
                try:
                    get_omr_module()
                except Exception as exc:
                    scanner_ok = False
                    scanner_err = str(exc)
                self._send_json(
                    {
                        "ok": True,
                        "version": APP_VERSION,
                        "offline": True,
                        "scanner_ready": scanner_ok,
                        "scanner_error": scanner_err,
                        "db_path": DB_PATH,
                        "cpu_count": os.cpu_count() or 2,
                    }
                )
                return

            if path == "/api/exams":
                self._send_json({"exams": list_exams()})
                return

            m = re.fullmatch(r"/api/exams/([^/]+)", path)
            if m:
                exam = get_exam(m.group(1))
                if not exam:
                    self._send_json({"error": "Exam not found"}, 404)
                else:
                    self._send_json({"exam": exam})
                return

            m = re.fullmatch(r"/api/exams/([^/]+)/results", path)
            if m:
                self._send_json({"results": list_results(m.group(1))})
                return

            m = re.fullmatch(r"/api/exams/([^/]+)/analysis", path)
            if m:
                self._send_json(compute_item_analysis(m.group(1)))
                return

            m = re.fullmatch(r"/api/exams/([^/]+)/export\.xlsx", path)
            if m:
                exam = get_exam(m.group(1))
                safe_name = re.sub(r"[^A-Za-z0-9_-]+", "_", (exam["name"] if exam else "exam"))
                data = _build_excel_report(m.group(1))
                self._send_bytes(
                    data,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    f"{safe_name}_OMR_Results.xlsx",
                )
                return

            m = re.fullmatch(r"/api/exams/([^/]+)/export\.csv", path)
            if m:
                exam = get_exam(m.group(1))
                safe_name = re.sub(r"[^A-Za-z0-9_-]+", "_", (exam["name"] if exam else "exam"))
                data = _build_csv_report(m.group(1))
                self._send_bytes(data, "text/csv; charset=utf-8", f"{safe_name}_OMR_Results.csv")
                return

            m = re.fullmatch(r"/api/exams/([^/]+)/sample-key\.csv", path)
            if m:
                exam = get_exam(m.group(1))
                t_type = exam["template_type"] if exam else "JEE_75"
                buf = io.StringIO()
                w = csv.writer(buf)
                w.writerow(["Subject", "Question", "Answer"])
                for _k, label, sq, eq in get_template_subjects(t_type):
                    for q in range(sq, eq + 1):
                        w.writerow([label, q, "A"])
                self._send_bytes(
                    buf.getvalue().encode("utf-8-sig"),
                    "text/csv; charset=utf-8",
                    f"sample_key_{t_type}.csv",
                )
                return

            if path == "/api/students":
                search = (qs.get("search") or [""])[0]
                cls = (qs.get("class_name") or [""])[0]
                self._send_json({"students": list_students(search=search, class_name=cls)})
                return

            if path == "/api/students/sample.csv":
                sample = (
                    "Student ID,Student Name,Class,Section,Father Name,Mobile\n"
                    "JY26-9001,Sample Student One,10TH,A,Father Name,9876543210\n"
                    "JY26-9002,Sample Student Two,10TH,A,Father Name,9876543211\n"
                )
                self._send_bytes(sample.encode("utf-8-sig"), "text/csv; charset=utf-8", "sample_students.csv")
                return

            m = re.fullmatch(r"/api/preview/([A-Za-z0-9_.-]+)", path)
            if m:
                fname = os.path.basename(m.group(1))
                full = os.path.join(PREVIEWS_DIR, fname)
                if not os.path.isfile(full):
                    self._send_json({"error": "Preview not found"}, 404)
                    return
                with open(full, "rb") as f:
                    self._send_bytes(f.read(), "image/jpeg")
                return

            # Static UI files (100% local, zero CDN)
            ui_dir = _get_ui_dir()
            rel = path.lstrip("/") or "index.html"
            full = os.path.abspath(os.path.join(ui_dir, rel))
            if not full.startswith(os.path.abspath(ui_dir)) or not os.path.isfile(full):
                full = os.path.join(ui_dir, "index.html")
            if not os.path.isfile(full):
                self._send_json({"error": "UI file missing"}, 404)
                return
            ctype = mimetypes.guess_type(full)[0] or "text/html; charset=utf-8"
            with open(full, "rb") as f:
                self._send_bytes(f.read(), ctype)
        except Exception as exc:
            self._send_json({"error": str(exc)}, 500)

    def do_POST(self) -> None:  # noqa: N802
        path = urllib.parse.urlparse(self.path).path
        try:
            if path == "/api/exams":
                exam = create_exam(self._read_json())
                self._send_json({"exam": exam}, 201)
                return

            m = re.fullmatch(r"/api/exams/([^/]+)/import-key", path)
            if m:
                exam = get_exam(m.group(1))
                if not exam:
                    self._send_json({"error": "Exam not found"}, 404)
                    return
                body = self._read_json()
                filename = str(body.get("filename") or "key.csv")
                raw_bytes = base64.b64decode(body.get("data_b64") or "")
                rows = _read_rows_from_upload(filename, raw_bytes)
                parsed = _parse_key_rows_to_dict(rows, exam["template_type"])
                if not parsed:
                    self._send_json({"error": "No valid A/B/C/D answer key rows found."}, 400)
                    return
                merged = dict(exam["answer_key"] or {})
                merged.update(parsed)
                updated = update_exam(exam["id"], {"answer_key": merged})
                self._send_json({"exam": updated, "imported": len(parsed)})
                return

            if path == "/api/students":
                stu = upsert_student(self._read_json())
                self._send_json({"student": stu}, 201)
                return

            if path == "/api/students/import":
                body = self._read_json()
                filename = str(body.get("filename") or "students.csv")
                raw_bytes = base64.b64decode(body.get("data_b64") or "")
                rows = _read_rows_from_upload(filename, raw_bytes)
                records = _parse_student_rows(rows)
                stats = bulk_upsert_students(records)
                self._send_json({"stats": stats, "total_students": len(list_students())})
                return

            if path == "/api/batch/prepare":
                body = self._read_json()
                filename = str(body.get("filename") or "sheet.jpg")
                raw_bytes = base64.b64decode(body.get("data_b64") or "")
                items = extract_sheet_images_from_upload(filename, raw_bytes)
                tokens = []
                with _TOKENS_LOCK:
                    for disp_name, temp_path in items:
                        tok = uuid.uuid4().hex
                        _PENDING_TOKENS[tok] = (disp_name, temp_path)
                        tokens.append({"token": tok, "display_name": disp_name})
                self._send_json({"items": tokens, "count": len(tokens)})
                return

            if path == "/api/batch/cancel":
                body = self._read_json()
                toks = body.get("tokens") or []
                removed = 0
                with _TOKENS_LOCK:
                    for t in toks:
                        entry = _PENDING_TOKENS.pop(t, None)
                        if entry and os.path.isfile(entry[1]):
                            try:
                                os.remove(entry[1])
                            except OSError:
                                pass
                            removed += 1
                self._send_json({"removed": removed})
                return

            m = re.fullmatch(r"/api/exams/([^/]+)/scan-token", path)
            if m:
                exam = get_exam(m.group(1))
                if not exam:
                    self._send_json({"error": "Exam not found"}, 404)
                    return
                body = self._read_json()
                tok = str(body.get("token") or "")
                with _TOKENS_LOCK:
                    entry = _PENDING_TOKENS.pop(tok, None)
                if not entry:
                    self._send_json({"error": "Sheet token not found or already cancelled"}, 404)
                    return
                disp_name, temp_path = entry
                student_map = get_student_lookup_map()
                scan_res = scan_single_sheet(temp_path, disp_name, exam, student_map=student_map)
                if not scan_res.get("success"):
                    self._send_json(scan_res, 200)
                    return
                saved = save_result(scan_res)
                self._send_json({"success": True, "result": saved})
                return

            self._send_json({"error": "Route not found"}, 404)
        except Exception as exc:
            self._send_json({"error": str(exc)}, 500)

    def do_PUT(self) -> None:  # noqa: N802
        path = urllib.parse.urlparse(self.path).path
        try:
            m = re.fullmatch(r"/api/exams/([^/]+)", path)
            if m:
                updated = update_exam(m.group(1), self._read_json())
                if not updated:
                    self._send_json({"error": "Exam not found"}, 404)
                else:
                    self._send_json({"exam": updated})
                return

            m = re.fullmatch(r"/api/results/([^/]+)", path)
            if m:
                updated = update_result(m.group(1), self._read_json())
                if not updated:
                    self._send_json({"error": "Result not found"}, 404)
                else:
                    self._send_json({"result": updated})
                return

            self._send_json({"error": "Route not found"}, 404)
        except Exception as exc:
            self._send_json({"error": str(exc)}, 500)

    def do_DELETE(self) -> None:  # noqa: N802
        path = urllib.parse.urlparse(self.path).path
        try:
            m = re.fullmatch(r"/api/exams/([^/]+)/results", path)
            if m:
                count = clear_exam_results(m.group(1))
                self._send_json({"deleted": count})
                return

            m = re.fullmatch(r"/api/exams/([^/]+)", path)
            if m:
                ok = delete_exam(m.group(1))
                self._send_json({"deleted": ok})
                return

            if path == "/api/students":
                count = clear_all_students()
                self._send_json({"deleted": count})
                return

            m = re.fullmatch(r"/api/students/([^/]+)", path)
            if m:
                ok = delete_student(m.group(1))
                self._send_json({"deleted": ok})
                return

            m = re.fullmatch(r"/api/results/([^/]+)", path)
            if m:
                ok = delete_result(m.group(1))
                self._send_json({"deleted": ok})
                return

            self._send_json({"error": "Route not found"}, 404)
        except Exception as exc:
            self._send_json({"error": str(exc)}, 500)


def start_server(port: int) -> ThreadingHTTPServer:
    server = ThreadingHTTPServer(("127.0.0.1", port), OMRStudioHandler)
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server


def main() -> None:
    os.makedirs(UPLOADS_DIR, exist_ok=True)
    init_db()
    port = _find_free_port(18765)
    url = f"http://127.0.0.1:{port}/"
    server = start_server(port)

    # Prefer native desktop window via pywebview (Windows Edge WebView2)
    try:
        import webview

        webview.create_window(
            title="JY OMR Studio — Offline Edition",
            url=url,
            width=1420,
            height=880,
            min_size=(1060, 680),
            text_select=True,
        )
        webview.start(gui="edgechromium")
        server.shutdown()
        return
    except Exception:
        pass

    # Fallback: open in default local browser and keep serving
    print(f"\nJY OMR Studio (100% Offline) running at: {url}")
    print(f"Database: {DB_PATH}")
    print("Close this window to stop the application.\n")
    try:
        webbrowser.open(url)
    except Exception:
        pass
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        server.shutdown()


if __name__ == "__main__":
    main()
