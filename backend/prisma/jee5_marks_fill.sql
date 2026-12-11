-- =====================================================================
-- JEE Mains Model Examination - 5  →  Marks Import
-- Exam date : 2026-07-25
-- examId    : 86f68e06-7fe0-4902-9908-4d47d9c497cc
-- Source    : D:\Rajesh\JEE Exams\JEE MAINS TEST - 5 (25.07.2026)\Result
--             (12 PDFs: 6thA-C, 7thA-C, 8thA-C, 9thA-C)
-- Rows      : 255 students; only subjects present in the source PDFs are imported.
--             5 PDFs lack some subject columns (6thA/7thA/8thC -> no CHEMISTRY;
--             8thB -> no PHYSICS; 9thB -> no PHYSICS/CHEMISTRY). Those are left blank.
--             Expected marks rows: 629 (not 765).
--             MATHEMATICS / PHYSICS / CHEMISTRY  (each out of 100)
-- AB rows   : marksObtained=0, grade='F', remarks='AB'  (same as app logic)
-- Idempotent: ON CONFLICT (studentId, examId, subjectId) DO UPDATE
-- DB        : jy_school_db  (VPS local Postgres)
-- SAFETY    : aborts (rollback) if any roll no or subject is unresolved.
-- =====================================================================

BEGIN;

-- 0) Staging: roll no -> raw marks from the PDFs
CREATE TEMP TABLE _jee5_src (roll text, mat text, phy text, che text) ON COMMIT DROP;
INSERT INTO _jee5_src (roll, mat, phy, che) VALUES
('JY26-6007','96','92',NULL),
('JY26-6001','96','80',NULL),
('JY26-6031','88','72',NULL),
('JY26-6047','80','80',NULL),
('JY26-6038','88','68',NULL),
('JY26-6015','60','92',NULL),
('JY26-6018','76','72',NULL),
('JY26-6021','76','72',NULL),
('JY26-6006','76','68',NULL),
('JY26-6025','76','68',NULL),
('JY26-6002','72','64',NULL),
('JY26-6032','76','56',NULL),
('JY26-6046','84','48',NULL),
('JY26-6003','72','56',NULL),
('JY26-6009','68','60',NULL),
('JY26-6011','68','60',NULL),
('JY26-6022','68','48',NULL),
('JY26-6057','56','56',NULL),
('JY26-6017','68','40',NULL),
('JY26-6008','52','40',NULL),
('JY26-6004','56','32',NULL),
('JY26-6023','40','40',NULL),
('JY26-6048','68','88','64'),
('JY26-6034','56','88','68'),
('JY26-6028','72','84','52'),
('JY26-6041','76','72','60'),
('JY26-6033','60','92','52'),
('JY26-6026','60','88','52'),
('JY26-6029','56','84','56'),
('JY26-6030','64','72','56'),
('JY26-6037','52','76','48'),
('JY26-6042','60','80','36'),
('JY26-6044','60','68','48'),
('JY26-6020','44','68','60'),
('JY26-6027','60','76','36'),
('JY26-6053','52','76','40'),
('JY26-6045','60','68','36'),
('JY26-6005','40','60','60'),
('JY26-6010','68','76','12'),
('JY26-6056','40','84','32'),
('JY26-6019','0','0','0'),
('JY26-6016','96','84','92'),
('JY26-6052','88','92','88'),
('JY26-6055','72','84','84'),
('JY26-6036','88','76','60'),
('JY26-6043','76','76','52'),
('JY26-6024','72','64','64'),
('JY26-6013','76','56','48'),
('JY26-6040','64','72','40'),
('JY26-6051','76','56','44'),
('JY26-6012','72','52','40'),
('JY26-6049','60','68','36'),
('JY26-6035','56','48','44'),
('JY26-6050','52','40','36'),
('JY26-6058','40','40','40'),
('JY26-6054','28','44','16'),
('JY26-6014','AB','AB','AB'),
('JY26-6039','AB','AB','AB'),
('JY26-7009','100','92',NULL),
('JY26-7023','100','92',NULL),
('JY26-7001','96','84',NULL),
('JY26-7007','92','88',NULL),
('JY26-7016','96','84',NULL),
('JY26-7020','92','88',NULL),
('JY26-7005','92','84',NULL),
('JY26-7018','96','76',NULL),
('JY26-7019','88','84',NULL),
('JY26-7010','84','68',NULL),
('JY26-7022','80','72',NULL),
('JY26-7017','68','76',NULL),
('JY26-7014','68','64',NULL),
('JY26-7003','64','64',NULL),
('JY26-7021','64','60',NULL),
('JY26-7008','60','56',NULL),
('JY26-7002','56','56',NULL),
('JY26-7013','48','48',NULL),
('JY26-7006','40','40',NULL),
('JY26-7012','52','20',NULL),
('JY26-7011','36','28',NULL),
('JY26-7004','AB','AB',NULL),
('JY26-7015','AB','AB',NULL),
('JY26-7045','68','88','88'),
('JY26-7074','76','88','80'),
('JY26-7026','72','84','84'),
('JY26-7052','80','88','72'),
('JY26-7048','67','88','80'),
('JY26-7036','76','76','80'),
('JY26-7056','60','88','72'),
('JY26-7039','48','80','88'),
('JY26-7041','48','84','84'),
('JY26-7031','76','80','56'),
('JY26-7030','44','76','84'),
('JY26-7035','68','64','64'),
('JY26-7044','44','84','68'),
('JY26-7054','52','64','80'),
('JY26-7058','68','76','48'),
('JY26-7024','64','76','48'),
('JY26-7028','56','84','44'),
('JY26-7072','64','64','56'),
('JY26-7057','40','64','72'),
('JY26-7037','36','64','52'),
('JY26-7065','36','60','52'),
('JY26-7063','72','72','AB'),
('JY26-7051','20','64','48'),
('JY26-7047','28','32','48'),
('JY26-7050','AB','AB','AB'),
('JY26-7068','72','72','AB'),
('JY26-7042','68','68','AB'),
('JY26-7038','68','64','AB'),
('JY26-7060','68','64','AB'),
('JY26-7071','60','68','AB'),
('JY26-7033','48','76','AB'),
('JY26-7040','52','72','AB'),
('JY26-7032','72','48','AB'),
('JY26-7043','64','56','AB'),
('JY26-7053','68','52','AB'),
('JY26-7059','60','60','AB'),
('JY26-7064','52','68','AB'),
('JY26-7062','64','52','AB'),
('JY26-7025','36','76','AB'),
('JY26-7029','36','72','AB'),
('JY26-7046','44','52','AB'),
('JY26-7066','48','48','AB'),
('JY26-7069','40','56','AB'),
('JY26-7049','36','36','20'),
('JY26-7073','48','40','AB'),
('JY26-7070','48','36','AB'),
('JY26-7067','56','24','AB'),
('JY26-7027','28','48','AB'),
('JY26-7034','24','52','AB'),
('JY26-7061','32','40','AB'),
('JY26-7055','20','24','AB'),
('JY26-8003','96','96','80'),
('JY26-8014','96','88','88'),
('JY26-8007','100','84','76'),
('JY26-8011','92','88','76'),
('JY26-8001','88','84','80'),
('JY26-8009','80','76','77'),
('JY26-8010','68','60','96'),
('JY26-8018','80','56','84'),
('JY26-8017','80','79','60'),
('JY26-8004','84','64','64'),
('JY26-8002','64','72','72'),
('JY26-8013','56','80','68'),
('JY26-8016','60','72','60'),
('JY26-8020','60','60','72'),
('JY26-8008','64','65','48'),
('JY26-8005','64','44','68'),
('JY26-8019','56','44','76'),
('JY26-8006','40','48','64'),
('JY26-8015','36','56','56'),
('JY26-8012','0','0','0'),
('JY26-8022','72',NULL,'76'),
('JY26-8024','80',NULL,'60'),
('JY26-8048','76',NULL,'60'),
('JY26-8021','68',NULL,'64'),
('JY26-8066','76',NULL,'52'),
('JY26-8035','72',NULL,'52'),
('JY26-8047','64',NULL,'60'),
('JY26-8049','80',NULL,'44'),
('JY26-8025','64',NULL,'56'),
('JY26-8026','56',NULL,'64'),
('JY26-8040','64',NULL,'48'),
('JY26-8052','60',NULL,'52'),
('JY26-8038','72',NULL,'36'),
('JY26-8027','44',NULL,'60'),
('JY26-8028','32',NULL,'60'),
('JY26-8036','40',NULL,'52'),
('JY26-8044','52',NULL,'40'),
('JY26-8032','60',NULL,'20'),
('JY26-8023','44',NULL,'32'),
('JY26-8033','48',NULL,'28'),
('JY26-8046','36',NULL,'40'),
('JY26-8030','32',NULL,'32'),
('JY26-8029','32',NULL,'28'),
('JY26-8054','44',NULL,'16'),
('JY26-8045','24',NULL,'28'),
('JY26-8043','AB',NULL,'AB'),
('JY26-8050','68','92',NULL),
('JY26-8051','72','88',NULL),
('JY26-8042','60','84',NULL),
('JY26-8041','64','76',NULL),
('JY26-8039','48','76',NULL),
('JY26-8037','52','68',NULL),
('JY26-8065','40','76',NULL),
('JY26-8063','48','56',NULL),
('JY26-8031','32','60',NULL),
('JY26-8034','28','64',NULL),
('JY26-8060','40','52',NULL),
('JY26-8056','52','36',NULL),
('JY26-8058','28','56',NULL),
('JY26-8057','16','60',NULL),
('JY26-8053','44','28',NULL),
('JY26-8061','32','40',NULL),
('JY26-8059','16','36',NULL),
('JY26-8062','12','36',NULL),
('JY26-8055','8','36',NULL),
('JY26-8064','8','36',NULL),
('JY26-8067','0','0',NULL),
('JY26-9001','92','96','68'),
('JY26-9003','84','92','60'),
('JY26-9002','84','72','72'),
('JY26-9007','84','92','52'),
('JY26-9009','76','84','60'),
('JY26-9010','72','88','52'),
('JY26-9023','72','80','60'),
('JY26-9004','76','80','52'),
('JY26-9012','64','84','60'),
('JY26-9017','60','80','64'),
('JY26-9018','60','88','52'),
('JY26-9006','68','80','48'),
('JY26-9016','48','88','60'),
('JY26-9005','68','72','52'),
('JY26-9020','72','68','48'),
('JY26-9011','64','72','48'),
('JY26-9019','44','80','56'),
('JY26-9008','60','64','52'),
('JY26-9014','48','72','44'),
('JY26-9015','40','72','52'),
('JY26-9021','56','56','52'),
('JY26-9013','56','64','36'),
('JY26-9025','40','44','52'),
('JY26-9022','52','28','24'),
('JY26-9024','12','60','32'),
('JY26-9034','64',NULL,NULL),
('JY26-9026','60',NULL,NULL),
('JY26-9027','56',NULL,NULL),
('JY26-9031','56',NULL,NULL),
('JY26-9036','56',NULL,NULL),
('JY26-9030','52',NULL,NULL),
('JY26-9033','52',NULL,NULL),
('JY26-9028','48',NULL,NULL),
('JY26-9042','48',NULL,NULL),
('JY26-9043','48',NULL,NULL),
('JY26-9045','48',NULL,NULL),
('JY26-9029','44',NULL,NULL),
('JY26-9037','44',NULL,NULL),
('JY26-9039','44',NULL,NULL),
('JY26-9041','44',NULL,NULL),
('JY26-9035','40',NULL,NULL),
('JY26-9038','40',NULL,NULL),
('JY26-9056','40',NULL,NULL),
('JY26-9040','32',NULL,NULL),
('JY26-9044','28',NULL,NULL),
('JY26-9032','AB',NULL,NULL),
('JY26-9046','AB',NULL,NULL),
('JY26-9051','48','52','52'),
('JY26-9047','44','40','64'),
('JY26-9049','52','52','40'),
('JY26-9053','48','48','44'),
('JY26-9048','48','44','44'),
('JY26-9054','48','40','44'),
('JY26-9050','44','44','40'),
('JY26-9055','44','44','40'),
('JY26-9052','0','0','0');

-- 1) Unpivot: roll -> (student_id, class_id, subject, raw mark)
CREATE TEMP TABLE _jee5_u ON COMMIT DROP AS
WITH u AS (
  SELECT roll, 'MATHEMATICS'::text AS subj_name, mat AS v FROM _jee5_src
  UNION ALL SELECT roll, 'PHYSICS',             phy FROM _jee5_src
  UNION ALL SELECT roll, 'CHEMISTRY',           che FROM _jee5_src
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
FROM (SELECT DISTINCT u.class_id, u.subj_name FROM _jee5_u u WHERE u.class_id IS NOT NULL) x
WHERE NOT EXISTS (
  SELECT 1 FROM "Subject" s
   WHERE s."classId" = x.class_id
     AND ( (x.subj_name = 'MATHEMATICS' AND (upper(s.name) LIKE 'MATH%' OR upper(s.code) LIKE 'MAT%'))
        OR (x.subj_name = 'PHYSICS'     AND (upper(s.name) LIKE 'PHYSIC%' OR upper(s.code) LIKE 'PHY%'))
        OR (x.subj_name = 'CHEMISTRY'   AND (upper(s.name) LIKE 'CHEM%'  OR upper(s.code) LIKE 'CHE%')) )
);

-- 3) Resolve each (student, subject) -> real subject id
CREATE TEMP TABLE _jee5_rows ON COMMIT DROP AS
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
FROM _jee5_u u;

-- 4) Safety gate: abort the whole transaction if anything is still unresolved
DO $$
DECLARE
  miss_stu text;
  miss_sub text;
BEGIN
  SELECT string_agg(DISTINCT s.roll, ', ') INTO miss_stu
  FROM _jee5_src s
  WHERE NOT EXISTS (SELECT 1 FROM "Student" st WHERE st."rollNo" = s.roll);

  SELECT string_agg(DISTINCT r.roll || ':' || r.subj_name, ', ') INTO miss_sub
  FROM _jee5_rows r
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
  '86f68e06-7fe0-4902-9908-4d47d9c497cc',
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
FROM _jee5_rows r
WHERE r.subject_id IS NOT NULL
ON CONFLICT ("studentId", "examId", "subjectId") DO UPDATE
  SET "marksObtained" = EXCLUDED."marksObtained",
      "maxMarks"      = EXCLUDED."maxMarks",
      grade           = EXCLUDED.grade,
      remarks         = EXCLUDED.remarks;

-- 6) Verification
SELECT count(*) AS marks_rows_for_exam5
FROM "Mark" WHERE "examId" = '86f68e06-7fe0-4902-9908-4d47d9c497cc';

COMMIT;
