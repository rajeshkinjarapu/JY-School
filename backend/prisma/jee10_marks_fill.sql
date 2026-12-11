-- =====================================================================
-- JEE Mains Model Examination - 10  →  Marks Import
-- Exam date : 2026-09-19
-- examId    : cd62a571-6d76-4054-8350-05882551cfff
-- Source    : D:\Rajesh\JEE Exams\JEE MAINS TEST - 10 (19.09.2026)\Results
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
CREATE TEMP TABLE _jee10_src (roll text, mat text, phy text, che text) ON COMMIT DROP;
INSERT INTO _jee10_src (roll, mat, phy, che) VALUES
-- 6th A
('JY26-6001','100','96','100'),
('JY26-6007','100','96','100'),
('JY26-6009','100','92','100'),
('JY26-6047','100','100','92'),
('JY26-6002','96','80','92'),
('JY26-6018','88','88','92'),
('JY26-6003','88','88','84'),
('JY26-6015','88','80','92'),
('JY26-6038','96','84','80'),
('JY26-6017','84','96','76'),
('JY26-6011','84','76','88'),
('JY26-6021','88','68','92'),
('JY26-6031','84','80','84'),
('JY26-6025','84','76','80'),
('JY26-6046','76','75','84'),
('JY26-6006','88','60','80'),
('JY26-6004','84','68','64'),
('JY26-6023','60','64','76'),
('JY26-6022','60','64','68'),
('JY26-6032','72','52','64'),
('JY26-6008','52','56','60'),
('JY26-6057','AB','AB','AB'),
-- 6th B
('JY26-6028','96','80','88'),
('JY26-6029','84','88','80'),
('JY26-6034','80','72','92'),
('JY26-6048','80','88','76'),
('JY26-6041','84','64','88'),
('JY26-6030','88','60','80'),
('JY26-6005','80','64','80'),
('JY26-6045','80','72','72'),
('JY26-6019','80','64','76'),
('JY26-6026','80','64','76'),
('JY26-6037','72','60','88'),
('JY26-6027','76','60','80'),
('JY26-6010','84','68','60'),
('JY26-6044','56','64','88'),
('JY26-6042','72','64','68'),
('JY26-6020','60','72','64'),
('JY26-6053','84','56','56'),
('JY26-6056','84','56','56'),
('JY26-6033','0','0','0'),
-- 6th C
('JY26-6016','96','84','88'),
('JY26-6055','88','80','100'),
('JY26-6052','96','72','92'),
('JY26-6014','92','68','88'),
('JY26-6013','76','76','84'),
('JY26-6036','92','56','88'),
('JY26-6039','80','76','72'),
('JY26-6043','88','60','68'),
('JY26-6051','96','52','64'),
('JY26-6049','84','60','64'),
('JY26-6012','80','64','60'),
('JY26-6040','80','64','60'),
('JY26-6050','76','52','60'),
('JY26-6058','68','56','60'),
('JY26-6035','52','52','60'),
('JY26-6054','48','52','56'),
('JY26-6024','AB','AB','AB'),
-- 7th A
('JY26-7001','96','96','96'),
('JY26-7005','100','92','96'),
('JY26-7018','100','92','92'),
('JY26-7019','100','92','92'),
('JY26-7009','92','88','96'),
('JY26-7017','96','96','80'),
('JY26-7022','88','88','96'),
('JY26-7010','88','88','92'),
('JY26-7023','100','92','76'),
('JY26-7007','88','80','92'),
('JY26-7016','100','88','72'),
('JY26-7014','88','88','76'),
('JY26-7003','100','84','64'),
('JY26-7020','88','80','76'),
('JY26-7021','80','92','64'),
('JY26-7004','76','68','72'),
('JY26-7015','68','76','72'),
('JY26-7008','80','64','60'),
('JY26-7006','88','56','56'),
('JY26-7012','60','60','80'),
('JY26-7013','68','60','60'),
('JY26-7011','60','52','48'),
('JY26-7002','48','52','56'),
-- 7th B
('JY26-7048','88','88','96'),
('JY26-7058','96','92','84'),
('JY26-7045','88','92','72'),
('JY26-7052','92','84','76'),
('JY26-7041','76','92','80'),
('JY26-7050','76','80','92'),
('JY26-7074','88','80','80'),
('JY26-7026','92','60','88'),
('JY26-7039','80','76','84'),
('JY26-7056','92','80','68'),
('JY26-7072','84','64','80'),
('JY26-7057','84','52','80'),
('JY26-7024','72','68','72'),
('JY26-7036','84','56','72'),
('JY26-7044','60','64','80'),
('JY26-7037','68','64','68'),
('JY26-7051','60','56','80'),
('JY26-7028','60','68','64'),
('JY26-7030','72','60','56'),
('JY26-7054','60','60','68'),
('JY26-7035','60','64','60'),
('JY26-7065','56','52','72'),
('JY26-7047','52','60','56'),
('JY26-7063','56','48','64'),
('JY26-7031','0','0','0'),
-- 7th C
('JY26-7038','92','80','100'),
('JY26-7049','88','80','72'),
('JY26-7029','80','64','80'),
('JY26-7042','72','56','88'),
('JY26-7053','80','60','76'),
('JY26-7025','80','52','80'),
('JY26-7046','76','52','84'),
('JY26-7059','76','64','68'),
('JY26-7040','72','52','80'),
('JY26-7068','68','56','80'),
('JY26-7069','72','52','80'),
('JY26-7033','68','56','76'),
('JY26-7027','72','56','68'),
('JY26-7032','74','56','60'),
('JY26-7060','68','60','60'),
('JY26-7061','56','68','64'),
('JY26-7071','56','60','68'),
('JY26-7066','52','56','58'),
('JY26-7043','52','56','52'),
('JY26-7073','48','52','56'),
('JY26-7070','52','48','48'),
('JY26-7067','40','44','48'),
('JY26-7034','AB','AB','AB'),
('JY26-7055','AB','AB','AB'),
('JY26-7062','AB','AB','AB'),
('JY26-7064','AB','AB','AB'),
-- 8th A
('JY26-8014','100','100','100'),
('JY26-8007','100','100','96'),
('JY26-8011','100','100','92'),
('JY26-8001','100','100','88'),
('JY26-8004','100','100','88'),
('JY26-8003','92','100','92'),
('JY26-8009','96','100','84'),
('JY26-8002','88','96','88'),
('JY26-8008','100','92','80'),
('JY26-8006','100','72','92'),
('JY26-8010','80','88','92'),
('JY26-8020','80','88','92'),
('JY26-8005','84','88','80'),
('JY26-8012','80','84','88'),
('JY26-8013','76','96','76'),
('JY26-8019','64','92','92'),
('JY26-8015','76','88','76'),
('JY26-8017','68','80','80'),
('JY26-8016','0','0','0'),
('JY26-8018','0','0','0'),
-- 8th B
('JY26-8022','100','96','88'),
('JY26-8027','100','96','88'),
('JY26-8021','96','92','92'),
('JY26-8024','96','88','96'),
('JY26-8066','92','92','96'),
('JY26-8043','96','88','92'),
('JY26-8047','88','96','92'),
('JY26-8049','88','88','100'),
('JY26-8048','84','92','88'),
('JY26-8026','84','80','92'),
('JY26-8035','72','92','92'),
('JY26-8038','88','88','80'),
('JY26-8025','84','92','76'),
('JY26-8032','76','96','76'),
('JY26-8036','84','96','68'),
('JY26-8023','68','96','80'),
('JY26-8033','92','92','60'),
('JY26-8044','64','100','80'),
('JY26-8052','84','80','72'),
('JY26-8030','56','92','84'),
('JY26-8045','52','96','72'),
('JY26-8029','60','72','80'),
('JY26-8046','56','60','76'),
('JY26-8054','52','72','60'),
('JY26-8028','0','0','0'),
('JY26-8040','0','0','0'),
-- 8th C
('JY26-8067','100','84','96'),
('JY26-8051','88','88','96'),
('JY26-8050','80','80','88'),
('JY26-8041','88','76','76'),
('JY26-8037','76','64','80'),
('JY26-8058','76','64','80'),
('JY26-8065','80','72','68'),
('JY26-8039','72','68','72'),
('JY26-8042','68','80','64'),
('JY26-8061','80','60','72'),
('JY26-8031','68','72','68'),
('JY26-8034','76','64','60'),
('JY26-8055','68','72','60'),
('JY26-8057','80','56','64'),
('JY26-8056','80','56','60'),
('JY26-8060','60','64','72'),
('JY26-8053','76','56','60'),
('JY26-8062','64','60','60'),
('JY26-8059','68','52','56'),
('JY26-8064','56','68','52'),
('JY26-8063','56','52','60'),
-- 9th A
('JY26-9001','100','100','96'),
('JY26-9003','100','100','96'),
('JY26-9002','92','96','92'),
('JY26-9010','88','96','68'),
('JY26-9008','96','88','64'),
('JY26-9005','96','84','64'),
('JY26-9014','96','84','60'),
('JY26-9012','92','88','56'),
('JY26-9013','88','84','64'),
('JY26-9004','92','100','40'),
('JY26-9017','80','92','60'),
('JY26-9016','84','92','52'),
('JY26-9006','88','80','56'),
('JY26-9009','92','88','44'),
('JY26-9018','68','92','64'),
('JY26-9007','100','80','40'),
('JY26-9019','84','84','52'),
('JY26-9011','84','80','52'),
('JY26-9022','88','76','52'),
('JY26-9020','76','80','52'),
('JY26-9015','64','84','56'),
('JY26-9021','84','60','48'),
('JY26-9025','72','60','56'),
('JY26-9024','68','60','52'),
('JY26-9023','0','0','0'),
-- 9th B
('JY26-9028','96','100','96'),
('JY26-9026','88','88','92'),
('JY26-9027','80','96','88'),
('JY26-9039','84','92','84'),
('JY26-9045','84','88','84'),
('JY26-9031','64','96','88'),
('JY26-9037','80','80','88'),
('JY26-9046','60','92','96'),
('JY26-9036','68','96','80'),
('JY26-9030','88','80','68'),
('JY26-9038','64','92','76'),
('JY26-9032','56','92','76'),
('JY26-9033','52','88','76'),
('JY26-9040','68','76','68'),
('JY26-9042','60','80','72'),
('JY26-9034','72','68','60'),
('JY26-9043','52','84','64'),
('JY26-9029','64','60','56'),
('JY26-9056','44','56','52'),
('JY26-9035','AB','AB','AB'),
('JY26-9041','AB','AB','AB'),
('JY26-9044','AB','AB','AB'),
-- 9th C
('JY26-9051','64','80','92'),
('JY26-9047','68','76','72'),
('JY26-9048','68','84','64'),
('JY26-9053','64','52','56'),
('JY26-9049','60','56','52'),
('JY26-9052','60','56','52'),
('JY26-9050','56','52','56'),
('JY26-9055','56','52','48'),
('JY26-9054','48','52','44');

-- 1) Unpivot: roll -> (student_id, class_id, subject, raw mark)
CREATE TEMP TABLE _jee10_u ON COMMIT DROP AS
WITH u AS (
  SELECT roll, 'MATHEMATICS'::text AS subj_name, mat AS v FROM _jee10_src
  UNION ALL SELECT roll, 'PHYSICS',             phy FROM _jee10_src
  UNION ALL SELECT roll, 'CHEMISTRY',           che FROM _jee10_src
)
SELECT
  st.id        AS student_id,
  st."classId" AS class_id,
  u.roll       AS roll,
  u.subj_name  AS subj_name,
  u.v          AS raw_mark
FROM u
JOIN "Student" st ON st."rollNo" = u.roll;

-- 2) Self-heal: create any missing class subject (MATHEMATICS / PHYSICS / CHEMISTRY).
--    Mirrors the app's bulkCreate auto-create (canonical name + 3-letter code).
--    (6th-B lost its PHYSICS / CHEMISTRY subjects when the class was recreated.)
INSERT INTO "Subject" (id, name, code, "classId")
SELECT gen_random_uuid()::text, x.subj_name, left(x.subj_name, 3), x.class_id
FROM (SELECT DISTINCT u.class_id, u.subj_name FROM _jee10_u u WHERE u.class_id IS NOT NULL) x
WHERE NOT EXISTS (
  SELECT 1 FROM "Subject" s
   WHERE s."classId" = x.class_id
     AND ( (x.subj_name = 'MATHEMATICS' AND (upper(s.name) LIKE 'MATH%' OR upper(s.code) LIKE 'MAT%'))
        OR (x.subj_name = 'PHYSICS'     AND (upper(s.name) LIKE 'PHYSIC%' OR upper(s.code) LIKE 'PHY%'))
        OR (x.subj_name = 'CHEMISTRY'   AND (upper(s.name) LIKE 'CHEM%'  OR upper(s.code) LIKE 'CHE%')) )
);

-- 3) Resolve each (student, subject) -> real subject id
CREATE TEMP TABLE _jee10_rows ON COMMIT DROP AS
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
FROM _jee10_u u;

-- 4) Safety gate: abort the whole transaction if anything is still unresolved
DO $$
DECLARE
  miss_stu text;
  miss_sub text;
BEGIN
  SELECT string_agg(DISTINCT s.roll, ', ') INTO miss_stu
  FROM _jee10_src s
  WHERE NOT EXISTS (SELECT 1 FROM "Student" st WHERE st."rollNo" = s.roll);

  SELECT string_agg(DISTINCT r.roll || ':' || r.subj_name, ', ') INTO miss_sub
  FROM _jee10_rows r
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
  'cd62a571-6d76-4054-8350-05882551cfff',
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
FROM _jee10_rows r
WHERE r.subject_id IS NOT NULL
ON CONFLICT ("studentId", "examId", "subjectId") DO UPDATE
  SET "marksObtained" = EXCLUDED."marksObtained",
      "maxMarks"      = EXCLUDED."maxMarks",
      grade           = EXCLUDED.grade,
      remarks         = EXCLUDED.remarks;

-- 4) Verification
SELECT count(*) AS marks_rows_for_exam10
FROM "Mark" WHERE "examId" = 'cd62a571-6d76-4054-8350-05882551cfff';

COMMIT;
