-- =====================================================================
-- Restore 15 deleted exams (JY-School, jy_school_db)
-- Date: 2026-12-11
-- Cause: deleteClass() cascade bug deleted all exams linked to a class
--        (and their marks). Dead Exam tuples were recovered via pg_dirtyread.
-- Source: pg_dirtyread('"Exam"') dead tuples (prefix columns only;
--         TOAST jsonb columns subjects/admitCardSettings could not be read).
-- NOTE:  Marks are NOT recoverable (already vacuumed; archive_mode=off;
--        no pre-delete backup exists). Restored exams start with 0 marks.
-- SAFETY: Take a fresh backup before running. Idempotent (ON CONFLICT DO NOTHING).
-- =====================================================================

BEGIN;

-- 1) Re-insert the 15 deleted exams (abf0a7fe NAVODAYA 08-10-2026 is skipped
--    because it is still live - the dead tuple was just an old row version).
INSERT INTO "Exam"
  (id, name, term, category, "examDate", "maxMarks", "passingMarks", "createdAt",
   "teacherAccessMode", "allowedTeacherIds", "admitCardPublished", "frozenClasses")
VALUES
  ('9f10a0fa-48a5-491c-bf03-ee5268a71edc','JEE Mains Model Examination - 1','','JEE','2026-06-27',300,40,'2026-08-17 05:10:10.463','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('5df1eb06-620f-4adb-8488-7291ef97c55a','JEE Mains Model Examination - 4','','JEE','2026-07-18',300,40,'2026-08-17 05:40:32.908','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('86f68e06-7fe0-4902-9908-4d47d9c497cc','JEE Mains Model Examination - 5','','JEE','2026-07-25',300,40,'2026-07-18 15:51:07.176','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('f8a15cc0-2543-4bef-9fcc-ec68b3af30c9','JEE Mains Model Examination - 6','','JEE','2026-08-07',300,40,'2026-08-07 03:33:11.530','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('63d9be7e-0a0a-48da-82f4-8c66a977db96','JEE Mains Model Examination - 7','','JEE','2026-08-29',300,40,'2026-08-29 06:32:50.356','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('748f25d3-3a54-47f7-97dd-b57e3e2a08cf','JEE Mains Model Examination - 8','','JEE','2026-09-05',300,40,'2026-09-06 02:08:14.794','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('b176cecf-8715-4c28-aeeb-37fa5489f628','JEE Mains Model Examination - 9','','JEE','2026-09-11',300,40,'2026-09-10 10:47:54.221','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('cd62a571-6d76-4054-8350-05882551cfff','JEE Mains Model Examination - 10','','JEE','2026-09-19',0,40,'2026-09-16 11:32:59.681','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('db7180d6-c82b-4eb4-91d9-8bc507d12f7f','JEE Mains Model Examination - 11','','JEE','2026-10-26',300,40,'2026-10-26 11:01:39.024','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('e11f4387-d16d-470e-bcab-ec11d49c0e93','JEE Mains Model Examination - 12','','JEE','2026-12-05',100,40,'2026-12-05 05:20:28.229','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('b613a855-676a-405c-8c95-c35ce3574b1d','Board Objective Examination - 1','','BOARD_OBJECTIVE','2026-08-14',0,40,'2026-08-14 05:48:34.255','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('2ed36928-b671-4cbb-bd52-54723268ba17','BOARD OBJECTIVE EXAMINATION - 2','','BOARD_OBJECTIVE','2026-11-28',0,40,'2026-11-27 10:38:11.727','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('9f997160-3621-4fe4-a596-f6d725bf6c70','FORMATIVE ASSESSMENT - 1','','FA','2026-08-17',245,40,'2026-08-14 08:16:48.346','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('9beeb20e-a04c-44ad-b500-604e1bd3e256','FORMATIVE ASSESSMENT - 2','','FA','2026-10-05',280,40,'2026-09-21 06:40:48.469','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb),
  ('619c3479-b1f3-4733-9700-6bb1cc51dc4d','SUMMATIVE ASSESSMENT -1','','SA','2026-10-09',300,40,'2026-11-03 04:01:59.105','ALL_TEACHERS','[]'::jsonb,false,'[]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 2) FA / SA exams -> ALL classes (NUR through 10th)
INSERT INTO "_ClassToExam" ("A","B")
SELECT c.id, e.id
FROM "Class" c
CROSS JOIN "Exam" e
WHERE e.id IN (
  '9f997160-3621-4fe4-a596-f6d725bf6c70',
  '9beeb20e-a04c-44ad-b500-604e1bd3e256',
  '619c3479-b1f3-4733-9700-6bb1cc51dc4d'
)
ON CONFLICT DO NOTHING;

-- 3) JEE + Board Objective exams -> grades 6th,7th,8th,9th,10th (all sections)
INSERT INTO "_ClassToExam" ("A","B")
SELECT c.id, e.id
FROM "Class" c
CROSS JOIN "Exam" e
WHERE c.name IN ('6th','7th','8th','9th','10th')
  AND e.id IN (
    '9f10a0fa-48a5-491c-bf03-ee5268a71edc','5df1eb06-620f-4adb-8488-7291ef97c55a',
    '86f68e06-7fe0-4902-9908-4d47d9c497cc','f8a15cc0-2543-4bef-9fcc-ec68b3af30c9',
    '63d9be7e-0a0a-48da-82f4-8c66a977db96','748f25d3-3a54-47f7-97dd-b57e3e2a08cf',
    'b176cecf-8715-4c28-aeeb-37fa5489f628','cd62a571-6d76-4054-8350-05882551cfff',
    'db7180d6-c82b-4eb4-91d9-8bc507d12f7f','e11f4387-d16d-470e-bcab-ec11d49c0e93',
    'b613a855-676a-405c-8c95-c35ce3574b1d','2ed36928-b671-4cbb-bd52-54723268ba17'
  )
ON CONFLICT DO NOTHING;

COMMIT;

-- Verify:
-- SELECT count(*) FROM "Exam";                 -- expect 9 + 15 = 24
-- SELECT count(*) FROM "_ClassToExam";         -- expect 18 + (3*24) + (12*13) = 246
