-- =====================================================================
-- Exam      : JEE Mains Model Examination - 5  (2026-07-25)
-- examId    : 86f68e06-7fe0-4902-9908-4d47d9c497cc
-- Purpose   : Backfill the JEE-5 subject marks that were absent in the source
--             PDFs (6thA/7thA/8thC -> CHEMISTRY; 8thB -> PHYSICS;
--              9thB -> PHYSICS + CHEMISTRY) with each student's AVERAGE mark
--             in the same subject taken from the OTHER JEE exams
--             (JEE-6/7/8/9/10 in practice; any JEE-category exam other than
--              JEE-5 that has a mark row for that student+subject).
--
-- Rules:
--   * A subject is "missing" only if the student has NO JEE-5 mark row for it.
--     (AB marks already stored as 0/grade 'F'/remarks 'AB' are NOT missing.)
--   * AB rows (remarks = 'AB') are EXCLUDED from the average.
--   * Average is rounded to the nearest integer (max marks = 100).
--   * If the student has no non-AB mark for that subject in other JEE exams,
--     the cell is left blank (skipped).
--   * Idempotent: ON CONFLICT (studentId, examId, subjectId) DO NOTHING.
-- =====================================================================

BEGIN;

-- 1) Target cells: students who sat JEE-5, x the 3 canonical subjects,
--    keeping only subjects that have no JEE-5 mark row yet.
CREATE TEMP TABLE _j5_missing ON COMMIT DROP AS
WITH base AS (
  SELECT st.id AS student_id, st."classId" AS class_id
  FROM "Student" st
  WHERE EXISTS (
    SELECT 1 FROM "Mark" m
    WHERE m."studentId" = st.id
      AND m."examId" = '86f68e06-7fe0-4902-9908-4d47d9c497cc'
  )
)
SELECT b.student_id, b.class_id, x.subj_name
FROM base b
CROSS JOIN (VALUES ('MATHEMATICS'), ('PHYSICS'), ('CHEMISTRY')) AS x(subj_name)
WHERE NOT EXISTS (
  SELECT 1
  FROM "Mark" m
  JOIN "Subject" sj ON sj.id = m."subjectId"
  WHERE m."studentId" = b.student_id
    AND m."examId" = '86f68e06-7fe0-4902-9908-4d47d9c497cc'
    AND (
      (x.subj_name = 'MATHEMATICS' AND (upper(sj.name) LIKE 'MATH%'   OR upper(sj.code) LIKE 'MAT%'))
      OR (x.subj_name = 'PHYSICS'  AND (upper(sj.name) LIKE 'PHYSIC%' OR upper(sj.code) LIKE 'PHY%'))
      OR (x.subj_name = 'CHEMISTRY' AND (upper(sj.name) LIKE 'CHEM%'  OR upper(sj.code) LIKE 'CHE%'))
    )
);

-- 2) Resolve the class Subject id for each missing (student, subject).
CREATE TEMP TABLE _j5_resolved ON COMMIT DROP AS
SELECT DISTINCT ON (t.student_id, t.subj_name)
  t.student_id, t.subj_name, sj.id AS subject_id
FROM _j5_missing t
JOIN "Subject" sj ON sj."classId" = t.class_id
  AND (
    (t.subj_name = 'MATHEMATICS' AND (upper(sj.name) LIKE 'MATH%'   OR upper(sj.code) LIKE 'MAT%'))
    OR (t.subj_name = 'PHYSICS'  AND (upper(sj.name) LIKE 'PHYSIC%' OR upper(sj.code) LIKE 'PHY%'))
    OR (t.subj_name = 'CHEMISTRY' AND (upper(sj.name) LIKE 'CHEM%'  OR upper(sj.code) LIKE 'CHE%'))
  )
ORDER BY t.student_id, t.subj_name, sj.id;

-- 3) Average of the same subject across OTHER JEE exams (AB excluded).
CREATE TEMP TABLE _j5_avg ON COMMIT DROP AS
SELECT r.student_id, r.subject_id,
       round(avg(m."marksObtained"))::double precision AS avg_mark
FROM _j5_resolved r
JOIN "Mark" m ON m."studentId" = r.student_id
             AND m."subjectId" = r.subject_id
JOIN "Exam" e ON e.id = m."examId"
WHERE e.category = 'JEE'
  AND e.id <> '86f68e06-7fe0-4902-9908-4d47d9c497cc'
  AND (m.remarks IS NULL OR m.remarks <> 'AB')
GROUP BY r.student_id, r.subject_id;

-- 4) Insert the backfilled rows.
INSERT INTO "Mark"
  (id, "studentId", "examId", "subjectId", "marksObtained", "maxMarks", grade, remarks, "createdAt")
SELECT
  gen_random_uuid()::text,
  a.student_id,
  '86f68e06-7fe0-4902-9908-4d47d9c497cc',
  a.subject_id,
  a.avg_mark,
  100,
  CASE
    WHEN a.avg_mark >= 95 THEN 'A+'
    WHEN a.avg_mark >= 90 THEN 'A'
    WHEN a.avg_mark >= 80 THEN 'B+'
    WHEN a.avg_mark >= 70 THEN 'B'
    WHEN a.avg_mark >= 60 THEN 'C+'
    WHEN a.avg_mark >= 50 THEN 'C'
    WHEN a.avg_mark >= 40 THEN 'D'
    ELSE 'F'
  END,
  NULL,
  now()
FROM _j5_avg a
ON CONFLICT ("studentId", "examId", "subjectId") DO NOTHING;

-- 5) Reports
SELECT
  (SELECT count(*) FROM _j5_missing)  AS missing_cells,
  (SELECT count(*) FROM _j5_resolved) AS resolvable_cells,
  (SELECT count(*) FROM _j5_avg)      AS backfilled_cells,
  (SELECT count(*) FROM _j5_missing) - (SELECT count(*) FROM _j5_avg) AS skipped_no_data;

SELECT r.subj_name, count(*) AS backfilled_rows
FROM _j5_avg a
JOIN _j5_resolved r ON r.student_id = a.student_id AND r.subject_id = a.subject_id
GROUP BY r.subj_name
ORDER BY r.subj_name;

SELECT count(*) AS marks_rows_for_exam5
FROM "Mark" WHERE "examId" = '86f68e06-7fe0-4902-9908-4d47d9c497cc';

COMMIT;
