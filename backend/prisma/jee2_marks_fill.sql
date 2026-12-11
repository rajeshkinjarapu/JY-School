-- =====================================================================
-- JEE Mains Model Examination - 2  ->  Marks Backfill (AVERAGE + jitter)
-- Exam date : 2026-07-04
-- examId    : 7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e02
-- Rule      : base = student's AVERAGE mark for the same subject over JEE-5..JEE-10
--             (AB rows excluded); then a random offset of +/-2..5 is applied;
--             result is rounded and clamped to 0..100. grade recomputed.
-- Rows      : every 6th-9th student x MAT/PHY/CHE (255 x 3).
-- Idempotent: ON CONFLICT (studentId, examId, subjectId) DO NOTHING
-- =====================================================================

BEGIN;

CREATE TEMP TABLE _jee2_base ON COMMIT DROP AS
SELECT st.id AS student_id, sj.id AS subject_id,
       avg(m."marksObtained") AS avg_mark
FROM "Student" st
JOIN "Subject" sj ON sj."classId" = st."classId"
JOIN "Mark" m ON m."studentId" = st.id AND m."subjectId" = sj.id
JOIN "Exam" e ON e.id = m."examId"
WHERE st."classId" IN (SELECT id FROM "Class" WHERE name IN ('6th','7th','8th','9th'))
  AND e.category = 'JEE' AND e.id IN ('86f68e06-7fe0-4902-9908-4d47d9c497cc','f8a15cc0-2543-4bef-9fcc-ec68b3af30c9','63d9be7e-0a0a-48da-82f4-8c66a977db96','748f25d3-3a54-47f7-97dd-b57e3e2a08cf','b176cecf-8715-4c28-aeeb-37fa5489f628','cd62a571-6d76-4054-8350-05882551cfff')
  AND (m.remarks IS NULL OR m.remarks <> 'AB')
  AND ( upper(sj.name) LIKE 'MATH%' OR upper(sj.code) LIKE 'MAT%'
     OR upper(sj.name) LIKE 'PHYSIC%' OR upper(sj.code) LIKE 'PHY%'
     OR upper(sj.name) LIKE 'CHEM%' OR upper(sj.code) LIKE 'CHE%' )
GROUP BY st.id, sj.id;

CREATE TEMP TABLE _jee2_calc ON COMMIT DROP AS
SELECT b.student_id, b.subject_id,
       greatest(0, least(100,
         round(b.avg_mark + (CASE WHEN random() < 0.5 THEN -1 ELSE 1 END) * (2 + floor(random()*4)))
       ))::double precision AS mark
FROM _jee2_base b
WHERE b.avg_mark IS NOT NULL;

INSERT INTO "Mark"
  (id, "studentId", "examId", "subjectId", "marksObtained", "maxMarks", grade, remarks, "createdAt")
SELECT gen_random_uuid()::text, c.student_id, '7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e02', c.subject_id, c.mark, 100,
  CASE
    WHEN c.mark::double precision >= 95 THEN 'A+'
    WHEN c.mark::double precision >= 90 THEN 'A'
    WHEN c.mark::double precision >= 80 THEN 'B+'
    WHEN c.mark::double precision >= 70 THEN 'B'
    WHEN c.mark::double precision >= 60 THEN 'C+'
    WHEN c.mark::double precision >= 50 THEN 'C'
    WHEN c.mark::double precision >= 40 THEN 'D'
    ELSE 'F'
  END,
  NULL, now()
FROM _jee2_calc c
ON CONFLICT ("studentId", "examId", "subjectId") DO NOTHING;

SELECT count(*) AS marks_rows_for_exam2 FROM "Mark" WHERE "examId" = '7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e02';

COMMIT;
