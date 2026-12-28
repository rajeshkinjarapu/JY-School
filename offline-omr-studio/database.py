"""
Local SQLite database layer for JY OMR Studio (100% Offline).
Stores exams, answer keys, student roster, scan results, and annotated image paths.
"""

import json
import os
import sqlite3
import sys
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional


def get_app_data_dir() -> str:
    """Return persistent writable folder beside the executable (portable) or script."""
    if getattr(sys, "frozen", False):
        base = os.path.dirname(os.path.abspath(sys.executable))
    else:
        base = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base, "data")
    os.makedirs(data_dir, exist_ok=True)
    os.makedirs(os.path.join(data_dir, "previews"), exist_ok=True)
    os.makedirs(os.path.join(data_dir, "uploads"), exist_ok=True)
    return data_dir


DB_PATH = os.path.join(get_app_data_dir(), "jy_omr_studio.db")
PREVIEWS_DIR = os.path.join(get_app_data_dir(), "previews")
UPLOADS_DIR = os.path.join(get_app_data_dir(), "uploads")


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


def init_db() -> None:
    conn = get_conn()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS exams (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                exam_date TEXT,
                template_type TEXT NOT NULL DEFAULT 'JEE_75',
                positive_marks REAL NOT NULL DEFAULT 4.0,
                negative_marks REAL NOT NULL DEFAULT 0.0,
                answer_key_json TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS students (
                id TEXT PRIMARY KEY,
                student_id TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                class_name TEXT DEFAULT '',
                section TEXT DEFAULT '',
                father_name TEXT DEFAULT '',
                mobile TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS results (
                id TEXT PRIMARY KEY,
                exam_id TEXT NOT NULL,
                source_file TEXT DEFAULT '',
                detected_id TEXT DEFAULT '',
                matched_student_id TEXT,
                student_name TEXT DEFAULT '',
                class_name TEXT DEFAULT '',
                section TEXT DEFAULT '',
                template_type TEXT NOT NULL,
                answers_json TEXT NOT NULL DEFAULT '{}',
                ambiguous_json TEXT NOT NULL DEFAULT '[]',
                subject_marks_json TEXT NOT NULL DEFAULT '{}',
                total_marks REAL NOT NULL DEFAULT 0.0,
                max_marks REAL NOT NULL DEFAULT 300.0,
                correct_count INTEGER NOT NULL DEFAULT 0,
                wrong_count INTEGER NOT NULL DEFAULT 0,
                multiple_count INTEGER NOT NULL DEFAULT 0,
                unattempted_count INTEGER NOT NULL DEFAULT 0,
                corner_aligned INTEGER NOT NULL DEFAULT 0,
                id_confident INTEGER NOT NULL DEFAULT 0,
                preview_file TEXT DEFAULT '',
                scanned_at TEXT NOT NULL,
                FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_results_exam_id ON results(exam_id);
            CREATE INDEX IF NOT EXISTS idx_students_sid ON students(student_id);
            """
        )
        conn.commit()
    finally:
        conn.close()


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def normalize_id(raw: str) -> str:
    return "".join(ch for ch in str(raw or "").upper().strip() if ch.isalnum())


def get_template_subjects(template_type: str):
    if template_type == "BOARD_OBJECTIVE_125":
        return [
            ("telugu", "TELUGU", 1, 25),
            ("hindi", "HINDI", 26, 50),
            ("english", "ENGLISH", 51, 75),
            ("biology", "BIOLOGY", 76, 100),
            ("social", "SOCIAL", 101, 125),
        ]
    return [
        ("maths", "MATHEMATICS", 1, 25),
        ("physics", "PHYSICS", 26, 50),
        ("chemistry", "CHEMISTRY", 51, 75),
    ]


def get_total_questions(template_type: str) -> int:
    return 125 if template_type == "BOARD_OBJECTIVE_125" else 75


def clean_mark(val: float):
    r = round(float(val), 2)
    return int(r) if r == int(r) else r


def score_answers_against_key(
    answers: Dict[str, str],
    answer_key: Dict[str, str],
    template_type: str,
    positive_marks: float,
    negative_marks: float,
) -> Dict[str, Any]:
    subjects = get_template_subjects(template_type)
    total_q = get_total_questions(template_type)
    options = ("A", "B", "C", "D")

    subject_marks: Dict[str, Any] = {}
    correct = 0
    wrong = 0
    multiple = 0
    unattempted = 0
    total_score = 0.0

    for key_name, _label, start_q, end_q in subjects:
        s_score = 0.0
        for q in range(start_q, end_q + 1):
            q_str = str(q)
            chosen = str(answers.get(q_str, "") or "").strip().upper()
            corr = str(answer_key.get(q_str, "") or "").strip().upper()

            if chosen == "MULTIPLE":
                multiple += 1
                if corr in options and negative_marks:
                    s_score -= float(negative_marks)
                continue

            if corr not in options:
                continue

            if chosen == corr:
                correct += 1
                s_score += float(positive_marks)
            elif chosen in options:
                wrong += 1
                if negative_marks:
                    s_score -= float(negative_marks)
            else:
                unattempted += 1

        subject_marks[key_name] = clean_mark(s_score)
        total_score += s_score

    # Keep backwards-compatible aliases for JEE_75
    if template_type != "BOARD_OBJECTIVE_125":
        subject_marks["math"] = subject_marks.get("maths", 0)
        subject_marks["phy"] = subject_marks.get("physics", 0)
        subject_marks["chem"] = subject_marks.get("chemistry", 0)

    total_clean = clean_mark(total_score)
    subject_marks["total"] = total_clean

    return {
        "subject_marks": subject_marks,
        "total_marks": total_clean,
        "max_marks": clean_mark(total_q * float(positive_marks)),
        "correct_count": correct,
        "wrong_count": wrong,
        "multiple_count": multiple,
        "unattempted_count": unattempted,
    }


def _row_to_exam(row: sqlite3.Row) -> Dict[str, Any]:
    key_dict = json.loads(row["answer_key_json"] or "{}")
    t_type = row["template_type"]
    total_q = get_total_questions(t_type)
    filled = sum(1 for k, v in key_dict.items() if str(v).upper() in ("A", "B", "C", "D") and str(k).isdigit() and 1 <= int(k) <= total_q)
    return {
        "id": row["id"],
        "name": row["name"],
        "exam_date": row["exam_date"] or "",
        "template_type": t_type,
        "positive_marks": row["positive_marks"],
        "negative_marks": row["negative_marks"],
        "answer_key": key_dict,
        "total_questions": total_q,
        "keys_filled": filled,
        "max_marks": clean_mark(total_q * float(row["positive_marks"])),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def list_exams() -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            """
            SELECT e.*,
                   (SELECT COUNT(*) FROM results r WHERE r.exam_id = e.id) AS result_count
            FROM exams e
            ORDER BY e.created_at DESC
            """
        ).fetchall()
        out = []
        for r in rows:
            item = _row_to_exam(r)
            item["result_count"] = r["result_count"]
            out.append(item)
        return out
    finally:
        conn.close()


def get_exam(exam_id: str) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM exams WHERE id = ?", (exam_id,)).fetchone()
        return _row_to_exam(row) if row else None
    finally:
        conn.close()


def create_exam(payload: Dict[str, Any]) -> Dict[str, Any]:
    exam_id = str(uuid.uuid4())
    t_type = str(payload.get("template_type") or "JEE_75").upper().strip()
    if t_type not in ("JEE_75", "BOARD_OBJECTIVE_125"):
        t_type = "JEE_75"
    default_pos = 2.0 if t_type == "BOARD_OBJECTIVE_125" else 4.0
    pos = float(payload.get("positive_marks") if payload.get("positive_marks") not in (None, "") else default_pos)
    neg = float(payload.get("negative_marks") if payload.get("negative_marks") not in (None, "") else 0.0)
    name = str(payload.get("name") or "Untitled Exam").strip()
    exam_date = str(payload.get("exam_date") or datetime.now().strftime("%Y-%m-%d")).strip()
    key_dict = payload.get("answer_key") or {}
    now = _now()

    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO exams (id, name, exam_date, template_type, positive_marks, negative_marks, answer_key_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (exam_id, name, exam_date, t_type, pos, neg, json.dumps(key_dict), now, now),
        )
        conn.commit()
    finally:
        conn.close()
    return get_exam(exam_id)  # type: ignore


def update_exam(exam_id: str, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    existing = get_exam(exam_id)
    if not existing:
        return None
    name = str(payload.get("name", existing["name"])).strip() or existing["name"]
    exam_date = str(payload.get("exam_date", existing["exam_date"])).strip()
    t_type = str(payload.get("template_type", existing["template_type"])).upper().strip()
    if t_type not in ("JEE_75", "BOARD_OBJECTIVE_125"):
        t_type = existing["template_type"]
    pos = float(payload.get("positive_marks", existing["positive_marks"]))
    neg = float(payload.get("negative_marks", existing["negative_marks"]))
    key_dict = payload.get("answer_key", existing["answer_key"])
    now = _now()

    conn = get_conn()
    try:
        conn.execute(
            """
            UPDATE exams
            SET name = ?, exam_date = ?, template_type = ?, positive_marks = ?, negative_marks = ?, answer_key_json = ?, updated_at = ?
            WHERE id = ?
            """,
            (name, exam_date, t_type, pos, neg, json.dumps(key_dict), now, exam_id),
        )
        conn.commit()
    finally:
        conn.close()

    recalculate_exam_results(exam_id)
    return get_exam(exam_id)


def delete_exam(exam_id: str) -> bool:
    conn = get_conn()
    try:
        previews = conn.execute("SELECT preview_file FROM results WHERE exam_id = ?", (exam_id,)).fetchall()
        cur = conn.execute("DELETE FROM exams WHERE id = ?", (exam_id,))
        conn.commit()
        for row in previews:
            pf = row["preview_file"]
            if pf:
                full = os.path.join(PREVIEWS_DIR, pf)
                if os.path.isfile(full):
                    try:
                        os.remove(full)
                    except OSError:
                        pass
        return cur.rowcount > 0
    finally:
        conn.close()


def list_students(search: str = "", class_name: str = "") -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        sql = "SELECT * FROM students WHERE 1=1"
        params: List[Any] = []
        if class_name:
            sql += " AND class_name = ?"
            params.append(class_name)
        if search:
            q = f"%{search.strip()}%"
            sql += " AND (student_id LIKE ? OR name LIKE ? OR father_name LIKE ? OR mobile LIKE ?)"
            params.extend([q, q, q, q])
        sql += " ORDER BY class_name, section, student_id"
        rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def get_student_lookup_map() -> Dict[str, Dict[str, Any]]:
    students = list_students()
    mapping: Dict[str, Dict[str, Any]] = {}
    for s in students:
        norm = normalize_id(s["student_id"])
        if norm:
            mapping[norm] = s
    return mapping


def upsert_student(payload: Dict[str, Any]) -> Dict[str, Any]:
    sid = str(payload.get("student_id") or "").strip().upper()
    name = str(payload.get("name") or "").strip()
    if not sid or not name:
        raise ValueError("Student ID and Name are required")
    cls = str(payload.get("class_name") or "").strip()
    sec = str(payload.get("section") or "").strip()
    father = str(payload.get("father_name") or "").strip()
    mobile = str(payload.get("mobile") or "").strip()
    now = _now()

    conn = get_conn()
    try:
        existing = conn.execute("SELECT id FROM students WHERE UPPER(student_id) = ?", (sid,)).fetchone()
        if existing:
            conn.execute(
                """
                UPDATE students SET student_id = ?, name = ?, class_name = ?, section = ?, father_name = ?, mobile = ?
                WHERE id = ?
                """,
                (sid, name, cls, sec, father, mobile, existing["id"]),
            )
            rid = existing["id"]
        else:
            rid = str(uuid.uuid4())
            conn.execute(
                """
                INSERT INTO students (id, student_id, name, class_name, section, father_name, mobile, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (rid, sid, name, cls, sec, father, mobile, now),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM students WHERE id = ?", (rid,)).fetchone()
        return dict(row)
    finally:
        conn.close()


def bulk_upsert_students(records: List[Dict[str, Any]]) -> Dict[str, int]:
    added = 0
    updated = 0
    skipped = 0
    now = _now()
    conn = get_conn()
    try:
        for rec in records:
            sid = str(rec.get("student_id") or "").strip().upper()
            name = str(rec.get("name") or "").strip()
            if not sid or not name:
                skipped += 1
                continue
            cls = str(rec.get("class_name") or "").strip()
            sec = str(rec.get("section") or "").strip()
            father = str(rec.get("father_name") or "").strip()
            mobile = str(rec.get("mobile") or "").strip()
            existing = conn.execute("SELECT id FROM students WHERE UPPER(student_id) = ?", (sid,)).fetchone()
            if existing:
                conn.execute(
                    """
                    UPDATE students SET student_id = ?, name = ?, class_name = ?, section = ?, father_name = ?, mobile = ?
                    WHERE id = ?
                    """,
                    (sid, name, cls, sec, father, mobile, existing["id"]),
                )
                updated += 1
            else:
                conn.execute(
                    """
                    INSERT INTO students (id, student_id, name, class_name, section, father_name, mobile, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (str(uuid.uuid4()), sid, name, cls, sec, father, mobile, now),
                )
                added += 1
        conn.commit()
        return {"added": added, "updated": updated, "skipped": skipped}
    finally:
        conn.close()


def delete_student(student_row_id: str) -> bool:
    conn = get_conn()
    try:
        cur = conn.execute("DELETE FROM students WHERE id = ?", (student_row_id,))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def clear_all_students() -> int:
    conn = get_conn()
    try:
        cur = conn.execute("DELETE FROM students")
        conn.commit()
        return cur.rowcount
    finally:
        conn.close()


def save_result(payload: Dict[str, Any]) -> Dict[str, Any]:
    rid = str(uuid.uuid4())
    now = _now()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO results (
                id, exam_id, source_file, detected_id, matched_student_id, student_name,
                class_name, section, template_type, answers_json, ambiguous_json,
                subject_marks_json, total_marks, max_marks, correct_count, wrong_count,
                multiple_count, unattempted_count, corner_aligned, id_confident, preview_file, scanned_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                rid,
                payload["exam_id"],
                payload.get("source_file", ""),
                payload.get("detected_id", ""),
                payload.get("matched_student_id"),
                payload.get("student_name", ""),
                payload.get("class_name", ""),
                payload.get("section", ""),
                payload["template_type"],
                json.dumps(payload.get("answers", {})),
                json.dumps(payload.get("ambiguous_questions", [])),
                json.dumps(payload.get("subject_marks", {})),
                float(payload.get("total_marks", 0)),
                float(payload.get("max_marks", 300)),
                int(payload.get("correct_count", 0)),
                int(payload.get("wrong_count", 0)),
                int(payload.get("multiple_count", 0)),
                int(payload.get("unattempted_count", 0)),
                1 if payload.get("corner_aligned") else 0,
                1 if payload.get("id_confident") else 0,
                payload.get("preview_file", ""),
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_result(rid)  # type: ignore


def _row_to_result(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "exam_id": row["exam_id"],
        "source_file": row["source_file"],
        "detected_id": row["detected_id"],
        "matched_student_id": row["matched_student_id"],
        "student_name": row["student_name"],
        "class_name": row["class_name"],
        "section": row["section"],
        "template_type": row["template_type"],
        "answers": json.loads(row["answers_json"] or "{}"),
        "ambiguous_questions": json.loads(row["ambiguous_json"] or "[]"),
        "subject_marks": json.loads(row["subject_marks_json"] or "{}"),
        "total_marks": clean_mark(row["total_marks"]),
        "max_marks": clean_mark(row["max_marks"]),
        "correct_count": row["correct_count"],
        "wrong_count": row["wrong_count"],
        "multiple_count": row["multiple_count"],
        "unattempted_count": row["unattempted_count"],
        "corner_aligned": bool(row["corner_aligned"]),
        "id_confident": bool(row["id_confident"]),
        "preview_file": row["preview_file"],
        "preview_url": f"/api/preview/{row['preview_file']}" if row["preview_file"] else "",
        "scanned_at": row["scanned_at"],
    }


def get_result(result_id: str) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM results WHERE id = ?", (result_id,)).fetchone()
        return _row_to_result(row) if row else None
    finally:
        conn.close()


def list_results(exam_id: str) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM results WHERE exam_id = ? ORDER BY total_marks DESC, correct_count DESC, scanned_at ASC",
            (exam_id,),
        ).fetchall()
        out = [_row_to_result(r) for r in rows]
        # Assign dense/standard competition rank
        prev_score = None
        current_rank = 0
        for idx, item in enumerate(out):
            if prev_score is None or item["total_marks"] != prev_score:
                current_rank = idx + 1
                prev_score = item["total_marks"]
            item["rank"] = current_rank
        return out
    finally:
        conn.close()


def update_result(result_id: str, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    existing = get_result(result_id)
    if not existing:
        return None
    exam = get_exam(existing["exam_id"])
    if not exam:
        return None

    matched_sid = payload.get("matched_student_id", existing["matched_student_id"])
    student_name = payload.get("student_name", existing["student_name"])
    class_name = payload.get("class_name", existing["class_name"])
    section = payload.get("section", existing["section"])

    if "matched_student_id" in payload and payload["matched_student_id"]:
        s_map = get_student_lookup_map()
        stu = s_map.get(normalize_id(payload["matched_student_id"]))
        if stu:
            matched_sid = stu["student_id"]
            student_name = stu["name"]
            class_name = stu["class_name"]
            section = stu["section"]

    answers = payload.get("answers", existing["answers"])
    scored = score_answers_against_key(
        answers=answers,
        answer_key=exam["answer_key"],
        template_type=exam["template_type"],
        positive_marks=exam["positive_marks"],
        negative_marks=exam["negative_marks"],
    )

    conn = get_conn()
    try:
        conn.execute(
            """
            UPDATE results
            SET matched_student_id = ?, student_name = ?, class_name = ?, section = ?,
                answers_json = ?, subject_marks_json = ?, total_marks = ?, max_marks = ?,
                correct_count = ?, wrong_count = ?, multiple_count = ?, unattempted_count = ?
            WHERE id = ?
            """,
            (
                matched_sid,
                student_name,
                class_name,
                section,
                json.dumps(answers),
                json.dumps(scored["subject_marks"]),
                scored["total_marks"],
                scored["max_marks"],
                scored["correct_count"],
                scored["wrong_count"],
                scored["multiple_count"],
                scored["unattempted_count"],
                result_id,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_result(result_id)


def recalculate_exam_results(exam_id: str) -> int:
    exam = get_exam(exam_id)
    if not exam:
        return 0
    conn = get_conn()
    try:
        rows = conn.execute("SELECT id, answers_json FROM results WHERE exam_id = ?", (exam_id,)).fetchall()
        for r in rows:
            answers = json.loads(r["answers_json"] or "{}")
            scored = score_answers_against_key(
                answers=answers,
                answer_key=exam["answer_key"],
                template_type=exam["template_type"],
                positive_marks=exam["positive_marks"],
                negative_marks=exam["negative_marks"],
            )
            conn.execute(
                """
                UPDATE results
                SET subject_marks_json = ?, total_marks = ?, max_marks = ?,
                    correct_count = ?, wrong_count = ?, multiple_count = ?, unattempted_count = ?
                WHERE id = ?
                """,
                (
                    json.dumps(scored["subject_marks"]),
                    scored["total_marks"],
                    scored["max_marks"],
                    scored["correct_count"],
                    scored["wrong_count"],
                    scored["multiple_count"],
                    scored["unattempted_count"],
                    r["id"],
                ),
            )
        conn.commit()
        return len(rows)
    finally:
        conn.close()


def delete_result(result_id: str) -> bool:
    conn = get_conn()
    try:
        row = conn.execute("SELECT preview_file FROM results WHERE id = ?", (result_id,)).fetchone()
        if row and row["preview_file"]:
            full = os.path.join(PREVIEWS_DIR, row["preview_file"])
            if os.path.isfile(full):
                try:
                    os.remove(full)
                except OSError:
                    pass
        cur = conn.execute("DELETE FROM results WHERE id = ?", (result_id,))
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def clear_exam_results(exam_id: str) -> int:
    conn = get_conn()
    try:
        rows = conn.execute("SELECT preview_file FROM results WHERE exam_id = ?", (exam_id,)).fetchall()
        for r in rows:
            if r["preview_file"]:
                full = os.path.join(PREVIEWS_DIR, r["preview_file"])
                if os.path.isfile(full):
                    try:
                        os.remove(full)
                    except OSError:
                        pass
        cur = conn.execute("DELETE FROM results WHERE exam_id = ?", (exam_id,))
        conn.commit()
        return cur.rowcount
    finally:
        conn.close()


def compute_item_analysis(exam_id: str) -> Dict[str, Any]:
    exam = get_exam(exam_id)
    if not exam:
        return {"questions": [], "summary": {}}
    results = list_results(exam_id)
    total_students = len(results)
    total_q = exam["total_questions"]
    key_dict = exam["answer_key"]
    subjects = get_template_subjects(exam["template_type"])

    def _subject_for_q(q_num: int) -> str:
        for _k, label, sq, eq in subjects:
            if sq <= q_num <= eq:
                return label
        return ""

    questions = []
    for q in range(1, total_q + 1):
        q_str = str(q)
        corr = str(key_dict.get(q_str, "") or "").upper()
        counts = {"A": 0, "B": 0, "C": 0, "D": 0, "MULTIPLE": 0, "BLANK": 0}
        correct_n = 0
        wrong_n = 0

        for res in results:
            ans = str(res["answers"].get(q_str, "") or "").upper()
            if ans in ("A", "B", "C", "D"):
                counts[ans] += 1
                if corr in ("A", "B", "C", "D"):
                    if ans == corr:
                        correct_n += 1
                    else:
                        wrong_n += 1
            elif ans == "MULTIPLE":
                counts["MULTIPLE"] += 1
                wrong_n += 1
            else:
                counts["BLANK"] += 1

        accuracy = round((correct_n / total_students) * 100.0, 1) if total_students else 0.0
        questions.append(
            {
                "q": q,
                "subject": _subject_for_q(q),
                "correct_option": corr or "-",
                "correct_count": correct_n,
                "wrong_count": wrong_n,
                "blank_count": counts["BLANK"],
                "accuracy": accuracy,
                "distribution": counts,
            }
        )

    # Subject averages
    subject_avgs = {}
    for k, label, _sq, _eq in subjects:
        vals = [float(r["subject_marks"].get(k, 0) or 0) for r in results]
        subject_avgs[label] = clean_mark(sum(vals) / len(vals)) if vals else 0

    totals = [float(r["total_marks"] or 0) for r in results]
    summary = {
        "total_students": total_students,
        "average_score": clean_mark(sum(totals) / len(totals)) if totals else 0,
        "highest_score": clean_mark(max(totals)) if totals else 0,
        "lowest_score": clean_mark(min(totals)) if totals else 0,
        "max_marks": exam["max_marks"],
        "subject_averages": subject_avgs,
        "matched_count": sum(1 for r in results if r["matched_student_id"]),
        "unmatched_count": sum(1 for r in results if not r["matched_student_id"]),
    }

    return {"questions": questions, "summary": summary}
