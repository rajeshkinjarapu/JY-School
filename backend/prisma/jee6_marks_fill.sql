-- =====================================================================
-- JEE Mains Model Examination - 6  →  Marks Import
-- Exam date : 2026-08-07
-- examId    : f8a15cc0-2543-4bef-9fcc-ec68b3af30c9
-- Source    : D:\Rajesh\JEE Exams\JEE MAINS TEST - 6 (08.08.2026)\Results
--             (12 PDFs: 6thA-C, 7thA-C, 8thA-C, 9thA-C)
-- Rows      : 255 students × 3 subjects
--             MATHEMATICS / PHYSICS / CHEMISTRY  (each out of 100)
-- AB rows   : marksObtained=0, grade='F', remarks='AB'  (same as app logic)
-- Idempotent: ON CONFLICT (studentId, examId, subjectId) DO UPDATE
-- DB        : jy_school_db  (VPS local Postgres)
-- SAFETY    : aborts (rollback) if any roll no or subject is unresolved.
-- =====================================================================

BEGIN;

-- 0) Staging: roll no -> raw marks from the PDFs
CREATE TEMP TABLE _jee6_src (roll text, mat text, phy text, che text) ON COMMIT DROP;
INSERT INTO _jee6_src (roll, mat, phy, che) VALUES
('JY26-6007','96','92','100'),
('JY26-6001','100','88','96'),
('JY26-6047','92','84','92'),
('JY26-6018','92','68','84'),
('JY26-6003','84','80','76'),
('JY26-6021','84','68','88'),
('JY26-6025','72','80','88'),
('JY26-6038','96','76','64'),
('JY26-6006','80','64','84'),
('JY26-6011','60','80','80'),
('JY26-6031','56','64','88'),
('JY26-6015','76','60','68'),
('JY26-6032','64','64','76'),
('JY26-6002','72','56','72'),
('JY26-6017','72','60','64'),
('JY26-6022','64','56','56'),
('JY26-6057','64','44','64'),
('JY26-6046','56','56','48'),
('JY26-6023','64','44','44'),
('JY26-6004','64','44','32'),
('JY26-6008','28','40','32'),
('JY26-6009','AB','AB','AB'),
('JY26-6033','80','84','88'),
('JY26-6028','80','80','76'),
('JY26-6019','84','68','76'),
('JY26-6041','76','68','80'),
('JY26-6048','64','76','72'),
('JY26-6005','56','64','84'),
('JY26-6045','68','64','72'),
('JY26-6037','80','64','56'),
('JY26-6020','56','60','80'),
('JY26-6034','56','64','76'),
('JY26-6030','60','68','64'),
('JY26-6026','60','68','60'),
('JY26-6053','56','60','52'),
('JY26-6029','64','60','40'),
('JY26-6042','52','64','48'),
('JY26-6010','56','48','56'),
('JY26-6027','56','68','32'),
('JY26-6044','44','56','48'),
('JY26-6056','28','44','52'),
('JY26-6016','92','68','100'),
('JY26-6052','88','72','92'),
('JY26-6043','84','52','72'),
('JY26-6036','76','32','88'),
('JY26-6014','52','48','88'),
('JY26-6040','64','52','72'),
('JY26-6049','56','56','68'),
('JY26-6051','92','40','44'),
('JY26-6055','52','56','68'),
('JY26-6039','60','30','84'),
('JY26-6024','48','32','76'),
('JY26-6050','52','32','72'),
('JY26-6035','56','32','64'),
('JY26-6013','56','32','60'),
('JY26-6012','48','44','52'),
('JY26-6058','44','28','32'),
('JY26-6054','AB','AB','AB'),
('JY26-7009','100','96','84'),
('JY26-7018','92','100','72'),
('JY26-7001','92','100','68'),
('JY26-7005','92','92','68'),
('JY26-7019','88','84','80'),
('JY26-7007','92','88','64'),
('JY26-7022','92','92','60'),
('JY26-7017','84','80','76'),
('JY26-7020','92','88','60'),
('JY26-7023','80','80','68'),
('JY26-7010','84','88','52'),
('JY26-7003','76','88','48'),
('JY26-7014','92','72','40'),
('JY26-7016','76','92','32'),
('JY26-7004','64','68','56'),
('JY26-7021','48','80','56'),
('JY26-7008','40','64','52'),
('JY26-7012','48','32','56'),
('JY26-7002','48','44','36'),
('JY26-7013','44','48','32'),
('JY26-7006','52','24','36'),
('JY26-7011','32','48','32'),
('JY26-7015','AB','AB','AB'),
('JY26-7048','56','68','84'),
('JY26-7041','60','68','72'),
('JY26-7050','44','60','92'),
('JY26-7052','60','68','68'),
('JY26-7056','68','60','68'),
('JY26-7026','52','60','72'),
('JY26-7030','44','64','76'),
('JY26-7074','64','56','64'),
('JY26-7039','40','64','72'),
('JY26-7045','32','60','80'),
('JY26-7057','56','56','44'),
('JY26-7031','48','76','28'),
('JY26-7036','56','44','52'),
('JY26-7058','56','60','36'),
('JY26-7028','40','52','52'),
('JY26-7047','36','60','48'),
('JY26-7037','36','36','68'),
('JY26-7054','48','32','60'),
('JY26-7072','40','36','60'),
('JY26-7051','40','40','52'),
('JY26-7065','32','48','52'),
('JY26-7024','56','44','16'),
('JY26-7035','24','24','68'),
('JY26-7044','AB','AB','AB'),
('JY26-7063','AB','AB','AB'),
('JY26-7049','72','52','56'),
('JY26-7038','72','44','60'),
('JY26-7029','60','56','56'),
('JY26-7060','40','56','68'),
('JY26-7046','52','60','40'),
('JY26-7053','36','44','72'),
('JY26-7034','28','68','52'),
('JY26-7025','32','56','56'),
('JY26-7032','56','32','48'),
('JY26-7043','52','20','60'),
('JY26-7062','60','32','40'),
('JY26-7027','28','36','60'),
('JY26-7059','56','24','44'),
('JY26-7066','44','28','52'),
('JY26-7068','32','48','44'),
('JY26-7071','52','36','36'),
('JY26-7042','32','28','60'),
('JY26-7040','36','32','48'),
('JY26-7064','36','48','28'),
('JY26-7070','28','32','48'),
('JY26-7069','48','32','24'),
('JY26-7033','24','40','36'),
('JY26-7061','36','48','16'),
('JY26-7067','40','28','28'),
('JY26-7055','32','20','40'),
('JY26-7073','32','24','36'),
('JY26-8007','88','80','92'),
('JY26-8014','84','88','88'),
('JY26-8003','60','80','88'),
('JY26-8011','72','68','76'),
('JY26-8001','76','64','68'),
('JY26-8004','84','60','60'),
('JY26-8018','56','64','80'),
('JY26-8002','64','52','80'),
('JY26-8017','40','68','80'),
('JY26-8013','52','52','76'),
('JY26-8020','52','44','84'),
('JY26-8016','44','56','76'),
('JY26-8008','72','44','52'),
('JY26-8010','40','60','68'),
('JY26-8015','52','52','56'),
('JY26-8006','44','44','68'),
('JY26-8019','48','44','56'),
('JY26-8012','40','52','52'),
('JY26-8005','24','40','52'),
('JY26-8009','AB','AB','AB'),
('JY26-8024','88','84','72'),
('JY26-8022','72','88','60'),
('JY26-8066','72','60','68'),
('JY26-8021','64','72','60'),
('JY26-8026','72','44','80'),
('JY26-8049','80','52','64'),
('JY26-8048','64','68','60'),
('JY26-8027','76','56','44'),
('JY26-8052','64','60','52'),
('JY26-8043','60','68','44'),
('JY26-8047','60','44','68'),
('JY26-8025','36','68','64'),
('JY26-8032','72','48','48'),
('JY26-8023','52','56','56'),
('JY26-8038','64','56','44'),
('JY26-8029','44','56','60'),
('JY26-8033','76','44','40'),
('JY26-8045','32','60','60'),
('JY26-8030','52','52','44'),
('JY26-8036','40','64','44'),
('JY26-8035','40','56','40'),
('JY26-8054','48','48','40'),
('JY26-8028','48','40','44'),
('JY26-8040','32','40','60'),
('JY26-8044','40','48','44'),
('JY26-8046','32','40','48'),
('JY26-8067','72','60','80'),
('JY26-8051','64','60','80'),
('JY26-8041','56','56','76'),
('JY26-8042','56','56','72'),
('JY26-8050','52','44','88'),
('JY26-8039','48','44','64'),
('JY26-8065','36','48','60'),
('JY26-8057','28','40','68'),
('JY26-8037','48','32','48'),
('JY26-8060','60','40','28'),
('JY26-8056','56','24','44'),
('JY26-8031','40','32','48'),
('JY26-8053','32','36','44'),
('JY26-8034','24','36','48'),
('JY26-8059','28','52','28'),
('JY26-8058','24','44','28'),
('JY26-8061','32','36','28'),
('JY26-8063','28','44','24'),
('JY26-8055','40','20','32'),
('JY26-8062','40','20','32'),
('JY26-8064','24','32','28'),
('JY26-9001','100','100','80'),
('JY26-9003','96','92','72'),
('JY26-9004','96','88','64'),
('JY26-9007','88','92','60'),
('JY26-9005','92','76','52'),
('JY26-9010','76','88','56'),
('JY26-9016','68','84','64'),
('JY26-9002','80','76','56'),
('JY26-9012','72','68','68'),
('JY26-9015','80','80','48'),
('JY26-9011','92','76','36'),
('JY26-9023','80','76','48'),
('JY26-9018','64','76','56'),
('JY26-9014','80','64','44'),
('JY26-9019','80','68','40'),
('JY26-9020','64','84','40'),
('JY26-9009','72','52','60'),
('JY26-9017','64','68','52'),
('JY26-9013','60','56','60'),
('JY26-9006','64','80','24'),
('JY26-9008','60','60','36'),
('JY26-9025','48','56','44'),
('JY26-9024','28','52','32'),
('JY26-9022','32','40','20'),
('JY26-9021','AB','AB','AB'),
('JY26-9028','80','76','64'),
('JY26-9026','72','76','64'),
('JY26-9039','76','72','64'),
('JY26-9027','64','64','52'),
('JY26-9036','76','60','44'),
('JY26-9045','64','64','44'),
('JY26-9032','56','56','48'),
('JY26-9034','68','36','56'),
('JY26-9042','60','44','52'),
('JY26-9033','52','52','48'),
('JY26-9043','48','36','64'),
('JY26-9030','48','48','48'),
('JY26-9037','28','68','48'),
('JY26-9046','44','40','48'),
('JY26-9031','40','44','44'),
('JY26-9035','40','36','48'),
('JY26-9040','28','52','40'),
('JY26-9029','44','40','32'),
('JY26-9038','40','36','40'),
('JY26-9041','24','48','32'),
('JY26-9056','24','36','40'),
('JY26-9044','40','32','16'),
('JY26-9053','56','44','52'),
('JY26-9051','44','52','48'),
('JY26-9049','44','44','48'),
('JY26-9050','44','52','40'),
('JY26-9048','44','40','48'),
('JY26-9055','44','44','44'),
('JY26-9047','48','36','44'),
('JY26-9052','44','44','40'),
('JY26-9054','44','44','40');

-- 1) Unpivot: roll -> (student_id, class_id, subject, raw mark)
CREATE TEMP TABLE _jee6_u ON COMMIT DROP AS
WITH u AS (
  SELECT roll, 'MATHEMATICS'::text AS subj_name, mat AS v FROM _jee6_src
  UNION ALL SELECT roll, 'PHYSICS',             phy FROM _jee6_src
  UNION ALL SELECT roll, 'CHEMISTRY',           che FROM _jee6_src
)
SELECT
  st.id        AS student_id,
  st."classId" AS class_id,
  u.roll       AS roll,
  u.subj_name  AS subj_name,
  u.v          AS raw_mark
FROM u
JOIN "Student" st ON st."rollNo" = u.roll
WHERE u.v IS NOT NULL AND u.v <> '';

-- 2) Self-heal: create any missing class subject (MATHEMATICS / PHYSICS / CHEMISTRY).
--    Mirrors the app's bulkCreate auto-create (canonical name + 3-letter code).
INSERT INTO "Subject" (id, name, code, "classId")
SELECT gen_random_uuid()::text, x.subj_name, left(x.subj_name, 3), x.class_id
FROM (SELECT DISTINCT u.class_id, u.subj_name FROM _jee6_u u WHERE u.class_id IS NOT NULL) x
WHERE NOT EXISTS (
  SELECT 1 FROM "Subject" s
   WHERE s."classId" = x.class_id
     AND ( (x.subj_name = 'MATHEMATICS' AND (upper(s.name) LIKE 'MATH%' OR upper(s.code) LIKE 'MAT%'))
        OR (x.subj_name = 'PHYSICS'     AND (upper(s.name) LIKE 'PHYSIC%' OR upper(s.code) LIKE 'PHY%'))
        OR (x.subj_name = 'CHEMISTRY'   AND (upper(s.name) LIKE 'CHEM%'  OR upper(s.code) LIKE 'CHE%')) )
);

-- 3) Resolve each (student, subject) -> real subject id
CREATE TEMP TABLE _jee6_rows ON COMMIT DROP AS
SELECT
  u.student_id,
  u.roll,
  u.subj_name,
  u.raw_mark,
  (SELECT s.id FROM "Subject" s
     WHERE s."classId" = u.class_id
       AND ( (u.subj_name = 'MATHEMATICS' AND (upper(s.name) LIKE 'MATH%' OR upper(s.code) LIKE 'MAT%'))
          OR (u.subj_name = 'PHYSICS'     AND (upper(s.name) LIKE 'PHYSIC%' OR upper(s.code) LIKE 'PHY%'))
          OR (u.subj_name = 'CHEMISTRY'   AND (upper(s.name) LIKE 'CHEM%'  OR upper(s.code) LIKE 'CHE%')) )
     ORDER BY (upper(s.name) = u.subj_name) DESC, length(s.name) ASC
     LIMIT 1) AS subject_id
FROM _jee6_u u;

-- 4) Safety gate: abort the whole transaction if anything is still unresolved
DO $$
DECLARE
  miss_stu text;
  miss_sub text;
BEGIN
  SELECT string_agg(DISTINCT s.roll, ', ') INTO miss_stu
  FROM _jee6_src s
  WHERE NOT EXISTS (SELECT 1 FROM "Student" st WHERE st."rollNo" = s.roll);

  SELECT string_agg(DISTINCT r.roll || ':' || r.subj_name, ', ') INTO miss_sub
  FROM _jee6_rows r
  WHERE r.subject_id IS NULL;

  IF miss_stu IS NOT NULL OR miss_sub IS NOT NULL THEN
    RAISE EXCEPTION 'IMPORT ABORTED. Missing students: [%]. Missing subject mapping: [%].', miss_stu, miss_sub;
  END IF;
END $$;

-- 5) Upsert the 765 mark rows
INSERT INTO "Mark"
  (id, "studentId", "examId", "subjectId", "marksObtained", "maxMarks", grade, remarks, "createdAt")
SELECT
  gen_random_uuid()::text,
  r.student_id,
  'f8a15cc0-2543-4bef-9fcc-ec68b3af30c9',
  r.subject_id,
  CASE WHEN r.raw_mark = 'AB' THEN 0 ELSE r.raw_mark::double precision END,
  100,
  CASE
    WHEN r.raw_mark = 'AB' THEN 'F'
    WHEN r.raw_mark::double precision >= 95 THEN 'A+'
    WHEN r.raw_mark::double precision >= 90 THEN 'A'
    WHEN r.raw_mark::double precision >= 80 THEN 'B+'
    WHEN r.raw_mark::double precision >= 70 THEN 'B'
    WHEN r.raw_mark::double precision >= 60 THEN 'C+'
    WHEN r.raw_mark::double precision >= 50 THEN 'C'
    WHEN r.raw_mark::double precision >= 40 THEN 'D'
    ELSE 'F'
  END,
  CASE WHEN r.raw_mark = 'AB' THEN 'AB' ELSE NULL END,
  now()
FROM _jee6_rows r
WHERE r.subject_id IS NOT NULL
ON CONFLICT ("studentId", "examId", "subjectId") DO UPDATE
  SET "marksObtained" = EXCLUDED."marksObtained",
      "maxMarks"      = EXCLUDED."maxMarks",
      grade           = EXCLUDED.grade,
      remarks         = EXCLUDED.remarks;

-- 6) Verification
SELECT count(*) AS marks_rows_for_exam6
FROM "Mark" WHERE "examId" = 'f8a15cc0-2543-4bef-9fcc-ec68b3af30c9';

COMMIT;
