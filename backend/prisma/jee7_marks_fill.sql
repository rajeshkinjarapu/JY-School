-- =====================================================================
-- JEE Mains Model Examination - 7  →  Marks Import
-- Exam date : 2026-08-29
-- examId    : 63d9be7e-0a0a-48da-82f4-8c66a977db96
-- Source    : D:\Rajesh\JEE Exams\JEE MAINS TEST - 7 (29.08.2026)\Results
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
CREATE TEMP TABLE _jee7_src (roll text, mat text, phy text, che text) ON COMMIT DROP;
INSERT INTO _jee7_src (roll, mat, phy, che) VALUES
('JY26-6047','92','92','96'),
('JY26-6007','88','96','92'),
('JY26-6001','84','92','84'),
('JY26-6025','80','84','96'),
('JY26-6038','76','76','92'),
('JY26-6009','80','68','92'),
('JY26-6015','72','84','80'),
('JY26-6002','72','88','72'),
('JY26-6003','64','84','84'),
('JY26-6006','72','64','88'),
('JY26-6031','64','80','80'),
('JY26-6018','68','76','68'),
('JY26-6023','68','49','92'),
('JY26-6011','56','64','84'),
('JY26-6032','60','68','76'),
('JY26-6017','56','64','76'),
('JY26-6046','64','64','56'),
('JY26-6004','60','64','56'),
('JY26-6022','48','72','44'),
('JY26-6008','AB','AB','AB'),
('JY26-6021','AB','AB','AB'),
('JY26-6057','AB','AB','AB'),
('JY26-6034','88','76','92'),
('JY26-6033','72','88','92'),
('JY26-6028','76','80','80'),
('JY26-6045','80','80','76'),
('JY26-6019','80','84','68'),
('JY26-6026','72','72','84'),
('JY26-6037','64','76','88'),
('JY26-6041','80','72','76'),
('JY26-6005','64','80','76'),
('JY26-6029','76','60','80'),
('JY26-6048','72','76','64'),
('JY26-6042','60','72','72'),
('JY26-6020','40','80','80'),
('JY26-6027','68','68','64'),
('JY26-6030','52','68','72'),
('JY26-6053','60','60','72'),
('JY26-6010','60','72','56'),
('JY26-6044','60','36','68'),
('JY26-6056','52','36','68'),
('JY26-6016','92','72','92'),
('JY26-6052','80','80','96'),
('JY26-6055','64','84','76'),
('JY26-6043','92','64','32'),
('JY26-6013','72','40','60'),
('JY26-6049','72','36','64'),
('JY26-6051','64','48','60'),
('JY26-6040','68','64','32'),
('JY26-6024','60','48','52'),
('JY26-6012','52','40','64'),
('JY26-6039','56','36','60'),
('JY26-6050','60','44','48'),
('JY26-6035','65','32','40'),
('JY26-6054','36','56','40'),
('JY26-6058','40','48','44'),
('JY26-6014','AB','AB','AB'),
('JY26-6036','AB','AB','AB'),
('JY26-7009','100','84','88'),
('JY26-7018','96','84','88'),
('JY26-7023','100','88','76'),
('JY26-7017','100','84','76'),
('JY26-7005','92','88','76'),
('JY26-7019','100','80','76'),
('JY26-7020','100','68','88'),
('JY26-7022','92','68','92'),
('JY26-7003','96','84','68'),
('JY26-7001','88','84','68'),
('JY26-7016','88','68','84'),
('JY26-7010','100','60','68'),
('JY26-7014','96','64','60'),
('JY26-7021','84','80','56'),
('JY26-7004','92','52','56'),
('JY26-7008','76','44','72'),
('JY26-7015','64','68','60'),
('JY26-7006','80','52','52'),
('JY26-7013','88','40','56'),
('JY26-7011','76','56','48'),
('JY26-7002','76','44','54'),
('JY26-7012','60','48','52'),
('JY26-7007','AB','AB','AB'),
('JY26-7026','80','88','96'),
('JY26-7041','76','88','100'),
('JY26-7048','88','76','88'),
('JY26-7052','84','80','88'),
('JY26-7045','76','76','96'),
('JY26-7050','76','84','88'),
('JY26-7056','92','64','84'),
('JY26-7024','76','60','96'),
('JY26-7058','68','72','84'),
('JY26-7036','84','48','88'),
('JY26-7074','72','56','88'),
('JY26-7028','68','60','68'),
('JY26-7044','56','60','80'),
('JY26-7031','68','68','56'),
('JY26-7054','64','48','80'),
('JY26-7035','60','52','72'),
('JY26-7037','44','64','76'),
('JY26-7051','48','44','88'),
('JY26-7030','48','44','84'),
('JY26-7047','44','56','76'),
('JY26-7065','44','48','76'),
('JY26-7072','40','44','76'),
('JY26-7063','40','52','64'),
('JY26-7039','0','0','0'),
('JY26-7057','0','0','0'),
('JY26-7029','96','72','72'),
('JY26-7040','80','68','84'),
('JY26-7059','92','68','68'),
('JY26-7069','80','52','90'),
('JY26-7064','76','68','72'),
('JY26-7068','88','64','64'),
('JY26-7025','80','52','80'),
('JY26-7027','72','60','76'),
('JY26-7049','96','40','72'),
('JY26-7033','64','64','76'),
('JY26-7046','88','36','76'),
('JY26-7032','80','52','64'),
('JY26-7034','76','52','68'),
('JY26-7055','84','48','64'),
('JY26-7061','80','48','68'),
('JY26-7042','88','48','56'),
('JY26-7053','76','48','68'),
('JY26-7062','84','68','40'),
('JY26-7070','80','64','44'),
('JY26-7073','68','56','64'),
('JY26-7060','84','54','36'),
('JY26-7071','72','48','52'),
('JY26-7043','60','56','52'),
('JY26-7066','52','52','60'),
('JY26-7067','48','52','56'),
('JY26-7038','AB','AB','AB'),
('JY26-8011','96','80','92'),
('JY26-8014','88','92','88'),
('JY26-8004','92','80','88'),
('JY26-8003','92','84','80'),
('JY26-8018','84','84','80'),
('JY26-8013','88','80','72'),
('JY26-8001','80','60','88'),
('JY26-8009','92','56','80'),
('JY26-8016','72','72','80'),
('JY26-8010','64','68','80'),
('JY26-8005','76','60','64'),
('JY26-8006','60','56','80'),
('JY26-8015','56','56','84'),
('JY26-8019','52','60','84'),
('JY26-8020','44','64','88'),
('JY26-8017','56','60','76'),
('JY26-8008','56','56','72'),
('JY26-8012','68','56','60'),
('JY26-8002','0','0','0'),
('JY26-8007','0','0','0'),
('JY26-8022','84','68','96'),
('JY26-8047','60','76','92'),
('JY26-8024','72','56','92'),
('JY26-8043','60','84','76'),
('JY26-8066','68','60','88'),
('JY26-8040','56','80','68'),
('JY26-8021','64','52','84'),
('JY26-8048','52','48','96'),
('JY26-8036','48','72','60'),
('JY26-8033','52','48','76'),
('JY26-8032','44','64','64'),
('JY26-8049','60','40','72'),
('JY26-8026','52','48','68'),
('JY26-8035','56','52','60'),
('JY26-8045','56','40','72'),
('JY26-8038','44','52','68'),
('JY26-8023','52','64','44'),
('JY26-8030','52','52','56'),
('JY26-8044','48','60','52'),
('JY26-8028','56','48','52'),
('JY26-8052','48','52','56'),
('JY26-8054','48','56','52'),
('JY26-8046','52','52','48'),
('JY26-8029','48','52','44'),
('JY26-8025','AB','AB','AB'),
('JY26-8027','AB','AB','AB'),
('JY26-8051','76','80','100'),
('JY26-8067','88','60','84'),
('JY26-8034','68','76','84'),
('JY26-8050','60','60','96'),
('JY26-8039','60','68','84'),
('JY26-8042','64','48','92'),
('JY26-8065','56','52','84'),
('JY26-8060','69','52','68'),
('JY26-8031','76','48','64'),
('JY26-8053','64','48','72'),
('JY26-8037','52','48','80'),
('JY26-8057','52','44','80'),
('JY26-8058','64','48','64'),
('JY26-8059','72','52','52'),
('JY26-8061','48','52','68'),
('JY26-8055','56','48','60'),
('JY26-8056','56','56','52'),
('JY26-8062','56','52','48'),
('JY26-8064','44','48','60'),
('JY26-8041','0','0','0'),
('JY26-8063','0','0','0'),
('JY26-9001','100','92','96'),
('JY26-9003','100','84','92'),
('JY26-9010','92','88','92'),
('JY26-9007','100','100','60'),
('JY26-9005','88','80','84'),
('JY26-9006','96','76','76'),
('JY26-9004','96','76','72'),
('JY26-9016','92','88','64'),
('JY26-9008','80','80','76'),
('JY26-9018','80','76','80'),
('JY26-9023','84','80','72'),
('JY26-9012','80','76','76'),
('JY26-9019','88','80','64'),
('JY26-9002','96','60','72'),
('JY26-9009','76','84','52'),
('JY26-9017','76','80','52'),
('JY26-9011','80','72','52'),
('JY26-9015','68','84','52'),
('JY26-9020','68','80','52'),
('JY26-9013','76','72','48'),
('JY26-9025','64','60','48'),
('JY26-9014','68','48','52'),
('JY26-9024','52','64','48'),
('JY26-9021','0','0','0'),
('JY26-9022','0','0','0'),
('JY26-9028','92','64','100'),
('JY26-9026','68','76','92'),
('JY26-9046','76','68','92'),
('JY26-9031','60','76','72'),
('JY26-9030','60','64','76'),
('JY26-9036','72','68','60'),
('JY26-9038','40','76','80'),
('JY26-9037','68','48','76'),
('JY26-9032','68','40','80'),
('JY26-9045','56','48','84'),
('JY26-9027','44','60','80'),
('JY26-9039','64','48','64'),
('JY26-9042','56','48','68'),
('JY26-9033','44','68','56'),
('JY26-9035','44','60','48'),
('JY26-9044','44','48','60'),
('JY26-9034','48','40','56'),
('JY26-9041','40','44','60'),
('JY26-9043','44','40','60'),
('JY26-9029','40','44','56'),
('JY26-9056','40','44','48'),
('JY26-9040','AB','AB','AB'),
('JY26-9053','64','72','68'),
('JY26-9048','68','68','64'),
('JY26-9047','52','60','72'),
('JY26-9049','48','60','52'),
('JY26-9050','48','48','60'),
('JY26-9051','44','48','56'),
('JY26-9054','48','56','44'),
('JY26-9052','48','52','44'),
('JY26-9055','0','0','0');

-- 1) Unpivot: roll -> (student_id, class_id, subject, raw mark)
CREATE TEMP TABLE _jee7_u ON COMMIT DROP AS
WITH u AS (
  SELECT roll, 'MATHEMATICS'::text AS subj_name, mat AS v FROM _jee7_src
  UNION ALL SELECT roll, 'PHYSICS',             phy FROM _jee7_src
  UNION ALL SELECT roll, 'CHEMISTRY',           che FROM _jee7_src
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
FROM (SELECT DISTINCT u.class_id, u.subj_name FROM _jee7_u u WHERE u.class_id IS NOT NULL) x
WHERE NOT EXISTS (
  SELECT 1 FROM "Subject" s
   WHERE s."classId" = x.class_id
     AND ( (x.subj_name = 'MATHEMATICS' AND (upper(s.name) LIKE 'MATH%' OR upper(s.code) LIKE 'MAT%'))
        OR (x.subj_name = 'PHYSICS'     AND (upper(s.name) LIKE 'PHYSIC%' OR upper(s.code) LIKE 'PHY%'))
        OR (x.subj_name = 'CHEMISTRY'   AND (upper(s.name) LIKE 'CHEM%'  OR upper(s.code) LIKE 'CHE%')) )
);

-- 3) Resolve each (student, subject) -> real subject id
CREATE TEMP TABLE _jee7_rows ON COMMIT DROP AS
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
FROM _jee7_u u;

-- 4) Safety gate: abort the whole transaction if anything is still unresolved
DO $$
DECLARE
  miss_stu text;
  miss_sub text;
BEGIN
  SELECT string_agg(DISTINCT s.roll, ', ') INTO miss_stu
  FROM _jee7_src s
  WHERE NOT EXISTS (SELECT 1 FROM "Student" st WHERE st."rollNo" = s.roll);

  SELECT string_agg(DISTINCT r.roll || ':' || r.subj_name, ', ') INTO miss_sub
  FROM _jee7_rows r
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
  '63d9be7e-0a0a-48da-82f4-8c66a977db96',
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
FROM _jee7_rows r
WHERE r.subject_id IS NOT NULL
ON CONFLICT ("studentId", "examId", "subjectId") DO UPDATE
  SET "marksObtained" = EXCLUDED."marksObtained",
      "maxMarks"      = EXCLUDED."maxMarks",
      grade           = EXCLUDED.grade,
      remarks         = EXCLUDED.remarks;

-- 6) Verification
SELECT count(*) AS marks_rows_for_exam7
FROM "Mark" WHERE "examId" = '63d9be7e-0a0a-48da-82f4-8c66a977db96';

COMMIT;
