-- =====================================================================
-- Create the two missing JEE exams:  JEE-2 (2026-07-04) and JEE-3 (2026-07-13)
-- They were never present in the DB (JEE-1,4,5..12 exist).
-- subjects JSON is copied from JEE-10 (canonical MAT/PHY/CHE 100 each) with the
-- embedded date rewritten; maxMarks=300, passingMarks=40. Linked to 6th-10th.
-- Idempotent (ON CONFLICT DO NOTHING). DB: jy_school_db
-- =====================================================================

BEGIN;

INSERT INTO "Exam"
  (id, name, term, category, "examDate", "maxMarks", "passingMarks", "createdAt",
   "teacherAccessMode", "allowedTeacherIds", "admitCardPublished", "frozenClasses", subjects)
SELECT v.id, v.name, '', 'JEE', v.dt::date, 300, 40, now(),
       'ALL_TEACHERS', '[]'::jsonb, false, '[]'::jsonb,
       replace(src.subjects::text, to_char(src."examDate", 'YYYY-MM-DD'), v.dt)::jsonb
FROM (VALUES
  ('7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e02','JEE Mains Model Examination - 2','2026-07-04'),
  ('7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e03','JEE Mains Model Examination - 3','2026-07-13')
) v(id, name, dt)
CROSS JOIN LATERAL (
  SELECT subjects, "examDate" FROM "Exam" WHERE id = 'cd62a571-6d76-4054-8350-05882551cfff'
) src
ON CONFLICT (id) DO NOTHING;

INSERT INTO "_ClassToExam" ("A", "B")
SELECT c.id, v.id
FROM "Class" c CROSS JOIN (VALUES ('7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e02'),('7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e03')) v(id)
WHERE c.name IN ('6th','7th','8th','9th','10th')
ON CONFLICT DO NOTHING;

SELECT name, "examDate", "maxMarks",
       jsonb_array_length(subjects->'globalSubjects') AS global_subjects
FROM "Exam" WHERE id IN ('7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e02','7c2f9e10-4b21-4a6f-9d33-1a2b3c4d5e03');

COMMIT;
