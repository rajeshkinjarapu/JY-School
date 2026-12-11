-- =====================================================================
-- Apply JEE-10 exam settings (subjects + max marks) to all other JEE exams
-- Source of truth : JEE Mains Model Examination - 10
--   subjects   : classConfigs + globalSubjects = MATHEMATICS / PHYSICS / CHEMISTRY (100 each)
--   maxMarks   : 300
--   passingMarks: 40
-- Every exam keeps its OWN date (the JSON "date" field is rewritten per exam).
-- Idempotent. DB: jy_school_db
-- =====================================================================

BEGIN;

UPDATE "Exam" t
SET subjects = replace(
                 (SELECT subjects::text FROM "Exam"
                   WHERE id = 'cd62a571-6d76-4054-8350-05882551cfff'),
                 '2026-09-19',
                 to_char(t."examDate", 'YYYY-MM-DD')
               )::jsonb,
    "maxMarks"     = 300,
    "passingMarks" = 40
WHERE t.category = 'JEE'
  AND t.id <> 'cd62a571-6d76-4054-8350-05882551cfff';

-- Verification
SELECT name, "maxMarks", "passingMarks",
       jsonb_array_length(subjects->'globalSubjects') AS global_subjects
FROM "Exam" WHERE category = 'JEE' ORDER BY "examDate";

COMMIT;
