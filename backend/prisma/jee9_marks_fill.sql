-- =====================================================================
-- JEE Mains Model Examination - 9  →  Marks Import
-- Exam date : 2026-09-11
-- examId    : b176cecf-8715-4c28-aeeb-37fa5489f628
-- Source    : D:\Rajesh\JEE Exams\JEE MAINS TEST - 9 (11.09.2026)\Results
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
CREATE TEMP TABLE _jee9_src (roll text, mat text, phy text, che text) ON COMMIT DROP;
INSERT INTO _jee9_src (roll, mat, phy, che) VALUES
-- 6th A
('JY26-6007','100','100','100'),
('JY26-6001','96','100','100'),
('JY26-6009','100','92','100'),
('JY26-6038','96','88','96'),
('JY26-6047','96','88','96'),
('JY26-6025','88','96','92'),
('JY26-6031','96','96','84'),
('JY26-6003','92','96','80'),
('JY26-6006','100','92','76'),
('JY26-6021','88','96','84'),
('JY26-6002','92','92','80'),
('JY26-6015','100','80','80'),
('JY26-6018','100','80','76'),
('JY26-6011','88','84','80'),
('JY26-6046','76','88','88'),
('JY26-6004','84','72','76'),
('JY26-6017','92','72','68'),
('JY26-6022','72','80','76'),
('JY26-6032','72','68','84'),
('JY26-6057','72','80','60'),
('JY26-6023','68','72','52'),
('JY26-6008','64','56','52'),
-- 6th B
('JY26-6028','92','84','92'),
('JY26-6019','92','88','84'),
('JY26-6033','100','80','84'),
('JY26-6026','96','80','80'),
('JY26-6037','84','80','92'),
('JY26-6045','88','80','84'),
('JY26-6048','84','76','88'),
('JY26-6053','84','80','80'),
('JY26-6030','68','88','84'),
('JY26-6041','84','72','84'),
('JY26-6005','88','72','72'),
('JY26-6010','80','76','68'),
('JY26-6020','72','72','80'),
('JY26-6029','88','72','60'),
('JY26-6044','76','72','64'),
('JY26-6042','72','64','72'),
('JY26-6027','88','64','48'),
('JY26-6056','76','64','60'),
('JY26-6034','0','0','0'),
-- 6th C
('JY26-6016','100','80','92'),
('JY26-6052','96','84','92'),
('JY26-6014','96','84','88'),
('JY26-6055','84','80','100'),
('JY26-6051','92','80','80'),
('JY26-6036','88','60','92'),
('JY26-6024','96','64','76'),
('JY26-6013','84','60','88'),
('JY26-6040','92','56','76'),
('JY26-6043','88','52','80'),
('JY26-6012','80','56','76'),
('JY26-6039','68','68','76'),
('JY26-6049','88','64','60'),
('JY26-6035','80','52','56'),
('JY26-6058','68','52','60'),
('JY26-6050','68','52','52'),
('JY26-6054','40','44','48'),
-- 7th A
('JY26-7018','100','100','92'),
('JY26-7023','92','100','96'),
('JY26-7001','92','100','92'),
('JY26-7005','88','100','92'),
('JY26-7009','84','100','96'),
('JY26-7019','92','92','88'),
('JY26-7020','92','92','88'),
('JY26-7022','96','96','76'),
('JY26-7010','84','84','92'),
('JY26-7017','76','96','84'),
('JY26-7014','84','100','56'),
('JY26-7003','88','76','72'),
('JY26-7007','76','92','64'),
('JY26-7021','88','64','80'),
('JY26-7016','84','84','60'),
('JY26-7004','72','92','60'),
('JY26-7013','72','80','64'),
('JY26-7015','64','88','56'),
('JY26-7012','56','64','80'),
('JY26-7002','84','60','48'),
('JY26-7008','76','52','64'),
('JY26-7006','72','68','48'),
('JY26-7011','56','60','48'),
-- 7th B
('JY26-7050','92','88','96'),
('JY26-7056','92','92','92'),
('JY26-7026','84','88','100'),
('JY26-7039','84','88','100'),
('JY26-7058','92','92','88'),
('JY26-7036','80','92','96'),
('JY26-7041','76','88','100'),
('JY26-7048','80','84','96'),
('JY26-7052','88','84','88'),
('JY26-7030','84','84','88'),
('JY26-7044','76','92','88'),
('JY26-7045','80','88','84'),
('JY26-7074','80','80','92'),
('JY26-7057','84','80','80'),
('JY26-7024','76','84','76'),
('JY26-7037','48','84','96'),
('JY26-7065','64','68','88'),
('JY26-7035','44','84','84'),
('JY26-7072','60','52','88'),
('JY26-7047','48','56','76'),
('JY26-7054','44','56','80'),
('JY26-7028','52','84','36'),
('JY26-7031','52','80','32'),
('JY26-7051','40','60','64'),
('JY26-7063','48','40','60'),
-- 7th C
('JY26-7038','96','84','100'),
('JY26-7040','92','76','96'),
('JY26-7029','96','76','89'),
('JY26-7025','100','76','76'),
('JY26-7046','96','72','76'),
('JY26-7060','96','72','72'),
('JY26-7059','92','72','72'),
('JY26-7033','64','80','84'),
('JY26-7053','84','68','76'),
('JY26-7068','96','80','52'),
('JY26-7049','96','76','52'),
('JY26-7027','64','64','93'),
('JY26-7069','96','76','48'),
('JY26-7064','92','60','64'),
('JY26-7073','84','88','44'),
('JY26-7034','88','68','56'),
('JY26-7032','88','68','44'),
('JY26-7062','88','68','40'),
('JY26-7043','88','48','56'),
('JY26-7071','88','52','44'),
('JY26-7070','80','52','48'),
('JY26-7061','60','40','56'),
('JY26-7055','60','44','40'),
('JY26-7067','32','40','36'),
('JY26-7042','AB','AB','AB'),
('JY26-7066','0','0','0'),
-- 8th A
('JY26-8001','92','100','92'),
('JY26-8007','92','100','92'),
('JY26-8011','96','92','92'),
('JY26-8003','92','88','96'),
('JY26-8014','96','96','84'),
('JY26-8004','96','92','84'),
('JY26-8018','88','96','84'),
('JY26-8005','92','92','80'),
('JY26-8020','80','92','92'),
('JY26-8009','80','92','88'),
('JY26-8016','80','88','84'),
('JY26-8013','76','92','80'),
('JY26-8017','76','80','92'),
('JY26-8006','72','88','84'),
('JY26-8008','96','88','56'),
('JY26-8002','68','92','76'),
('JY26-8015','80','80','76'),
('JY26-8010','68','76','84'),
('JY26-8012','72','76','80'),
('JY26-8019','68','88','68'),
-- 8th B
('JY26-8022','80','96','100'),
('JY26-8066','80','92','96'),
('JY26-8049','76','88','92'),
('JY26-8024','76','84','92'),
('JY26-8021','56','96','92'),
('JY26-8032','64','96','84'),
('JY26-8027','52','92','96'),
('JY26-8048','60','92','88'),
('JY26-8038','76','84','68'),
('JY26-8047','48','96','84'),
('JY26-8054','52','88','80'),
('JY26-8044','40','84','92'),
('JY26-8025','48','92','72'),
('JY26-8026','68','72','72'),
('JY26-8035','48','84','80'),
('JY26-8043','40','84','88'),
('JY26-8023','44','88','72'),
('JY26-8030','48','72','84'),
('JY26-8029','48','84','68'),
('JY26-8052','40','76','80'),
('JY26-8036','52','80','60'),
('JY26-8040','52','80','60'),
('JY26-8046','48','80','52'),
('JY26-8028','48','64','60'),
('JY26-8033','36','72','60'),
('JY26-8045','40','76','52'),
-- 8th C
('JY26-8067','68','84','100'),
('JY26-8051','52','84','100'),
('JY26-8042','56','64','96'),
('JY26-8050','56','68','92'),
('JY26-8034','56','80','72'),
('JY26-8041','52','64','92'),
('JY26-8037','56','72','76'),
('JY26-8057','52','60','80'),
('JY26-8031','48','72','68'),
('JY26-8055','52','56','72'),
('JY26-8065','52','48','76'),
('JY26-8056','52','56','64'),
('JY26-8058','52','48','68'),
('JY26-8061','48','44','76'),
('JY26-8062','64','48','56'),
('JY26-8064','52','56','60'),
('JY26-8053','52','52','56'),
('JY26-8060','52','48','48'),
('JY26-8063','48','40','52'),
('JY26-8059','49','44','44'),
('JY26-8039','AB','AB','AB'),
-- 9th A
('JY26-9001','100','100','100'),
('JY26-9003','96','100','84'),
('JY26-9004','100','100','72'),
('JY26-9023','96','96','80'),
('JY26-9005','96','88','84'),
('JY26-9006','100','88','80'),
('JY26-9009','88','96','80'),
('JY26-9007','88','92','80'),
('JY26-9010','88','96','76'),
('JY26-9002','88','84','84'),
('JY26-9008','84','96','76'),
('JY26-9012','100','96','60'),
('JY26-9015','80','92','60'),
('JY26-9013','72','96','56'),
('JY26-9014','80','88','56'),
('JY26-9016','68','88','68'),
('JY26-9011','80','88','52'),
('JY26-9018','60','96','64'),
('JY26-9020','60','96','64'),
('JY26-9017','60','92','64'),
('JY26-9019','60','92','64'),
('JY26-9022','72','92','44'),
('JY26-9025','64','88','56'),
('JY26-9021','64','84','52'),
('JY26-9024','40','88','40'),
-- 9th B
('JY26-9028','96','96','88'),
('JY26-9039','84','96','100'),
('JY26-9026','80','96','100'),
('JY26-9046','64','100','92'),
('JY26-9027','52','96','96'),
('JY26-9045','60','84','96'),
('JY26-9031','52','88','96'),
('JY26-9038','56','92','88'),
('JY26-9030','48','92','92'),
('JY26-9035','60','76','92'),
('JY26-9029','72','96','56'),
('JY26-9036','48','92','84'),
('JY26-9032','48','76','96'),
('JY26-9033','52','76','92'),
('JY26-9037','60','76','80'),
('JY26-9040','56','76','84'),
('JY26-9042','56','68','88'),
('JY26-9044','52','72','80'),
('JY26-9034','60','52','76'),
('JY26-9041','52','56','76'),
('JY26-9043','48','72','56'),
('JY26-9056','40','52','60'),
-- 9th C
('JY26-9048','56','88','84'),
('JY26-9047','56','88','72'),
('JY26-9053','64','72','76'),
('JY26-9054','44','48','96'),
('JY26-9052','48','72','60'),
('JY26-9049','52','56','60'),
('JY26-9050','44','68','52'),
('JY26-9051','40','44','68'),
('JY26-9055','48','44','48');

-- 1) Unpivot: roll -> (student_id, class_id, subject, raw mark)
CREATE TEMP TABLE _jee9_u ON COMMIT DROP AS
WITH u AS (
  SELECT roll, 'MATHEMATICS'::text AS subj_name, mat AS v FROM _jee9_src
  UNION ALL SELECT roll, 'PHYSICS',             phy FROM _jee9_src
  UNION ALL SELECT roll, 'CHEMISTRY',           che FROM _jee9_src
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
INSERT INTO "Subject" (id, name, code, "classId")
SELECT gen_random_uuid()::text, x.subj_name, left(x.subj_name, 3), x.class_id
FROM (SELECT DISTINCT u.class_id, u.subj_name FROM _jee9_u u WHERE u.class_id IS NOT NULL) x
WHERE NOT EXISTS (
  SELECT 1 FROM "Subject" s
   WHERE s."classId" = x.class_id
     AND ( (x.subj_name = 'MATHEMATICS' AND (upper(s.name) LIKE 'MATH%' OR upper(s.code) LIKE 'MAT%'))
        OR (x.subj_name = 'PHYSICS'     AND (upper(s.name) LIKE 'PHYSIC%' OR upper(s.code) LIKE 'PHY%'))
        OR (x.subj_name = 'CHEMISTRY'   AND (upper(s.name) LIKE 'CHEM%'  OR upper(s.code) LIKE 'CHE%')) )
);

-- 3) Resolve each (student, subject) -> real subject id
CREATE TEMP TABLE _jee9_rows ON COMMIT DROP AS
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
FROM _jee9_u u;

-- 4) Safety gate: abort the whole transaction if anything is still unresolved
DO $$
DECLARE
  miss_stu text;
  miss_sub text;
BEGIN
  SELECT string_agg(DISTINCT s.roll, ', ') INTO miss_stu
  FROM _jee9_src s
  WHERE NOT EXISTS (SELECT 1 FROM "Student" st WHERE st."rollNo" = s.roll);

  SELECT string_agg(DISTINCT r.roll || ':' || r.subj_name, ', ') INTO miss_sub
  FROM _jee9_rows r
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
  'b176cecf-8715-4c28-aeeb-37fa5489f628',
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
FROM _jee9_rows r
WHERE r.subject_id IS NOT NULL
ON CONFLICT ("studentId", "examId", "subjectId") DO UPDATE
  SET "marksObtained" = EXCLUDED."marksObtained",
      "maxMarks"      = EXCLUDED."maxMarks",
      grade           = EXCLUDED.grade,
      remarks         = EXCLUDED.remarks;

-- 6) Verification
SELECT count(*) AS marks_rows_for_exam9
FROM "Mark" WHERE "examId" = 'b176cecf-8715-4c28-aeeb-37fa5489f628';

COMMIT;
