-- =====================================================================
-- JEE Mains Model Examination - 8  →  Marks Import
-- Exam date : 2026-09-05
-- examId    : 748f25d3-3a54-47f7-97dd-b57e3e2a08cf
-- Source    : D:\Rajesh\JEE Exams\JEE MAINS TEST - 8 (05.09.2026)\Results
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
CREATE TEMP TABLE _jee8_src (roll text, mat text, phy text, che text) ON COMMIT DROP;
INSERT INTO _jee8_src (roll, mat, phy, che) VALUES
('JY26-6007','100','96','96'),
('JY26-6047','100','80','96'),
('JY26-6001','96','88','80'),
('JY26-6009','76','92','96'),
('JY26-6015','96','84','76'),
('JY26-6021','84','88','80'),
('JY26-6046','72','80','92'),
('JY26-6025','80','92','68'),
('JY26-6011','68','68','96'),
('JY26-6006','68','80','76'),
('JY26-6017','68','76','80'),
('JY26-6018','80','72','72'),
('JY26-6031','64','88','72'),
('JY26-6038','80','76','68'),
('JY26-6002','72','80','68'),
('JY26-6003','80','80','42'),
('JY26-6022','64','76','60'),
('JY26-6032','68','68','64'),
('JY26-6023','68','64','60'),
('JY26-6057','68','64','60'),
('JY26-6004','64','60','56'),
('JY26-6008','68','56','52'),
('JY26-6029','88','96','68'),
('JY26-6030','64','92','80'),
('JY26-6019','60','92','76'),
('JY26-6028','76','92','56'),
('JY26-6034','64','88','72'),
('JY26-6037','68','84','72'),
('JY26-6045','60','96','68'),
('JY26-6033','68','88','64'),
('JY26-6048','64','84','72'),
('JY26-6056','60','92','68'),
('JY26-6044','64','80','68'),
('JY26-6020','60','88','56'),
('JY26-6026','56','88','60'),
('JY26-6041','68','84','52'),
('JY26-6005','60','84','56'),
('JY26-6053','64','80','56'),
('JY26-6010','56','76','64'),
('JY26-6042','60','80','56'),
('JY26-6027','52','72','56'),
('JY26-6016','100','92','88'),
('JY26-6052','88','92','80'),
('JY26-6055','76','88','84'),
('JY26-6043','92','72','52'),
('JY26-6039','76','64','64'),
('JY26-6049','76','76','52'),
('JY26-6051','96','56','52'),
('JY26-6013','80','52','60'),
('JY26-6035','76','60','56'),
('JY26-6040','72','68','52'),
('JY26-6024','60','68','52'),
('JY26-6012','68','52','56'),
('JY26-6050','68','52','52'),
('JY26-6058','52','64','56'),
('JY26-6054','44','48','52'),
('JY26-6014','AB','AB','AB'),
('JY26-6036','AB','AB','AB'),
('JY26-7022','100','84','96'),
('JY26-7009','92','92','92'),
('JY26-7019','96','84','84'),
('JY26-7005','96','88','68'),
('JY26-7018','100','80','72'),
('JY26-7023','96','72','80'),
('JY26-7016','100','72','72'),
('JY26-7020','92','72','72'),
('JY26-7017','88','72','64'),
('JY26-7001','88','64','68'),
('JY26-7003','84','68','64'),
('JY26-7007','92','60','64'),
('JY26-7008','76','68','72'),
('JY26-7014','92','60','64'),
('JY26-7011','80','68','64'),
('JY26-7015','92','64','56'),
('JY26-7006','76','68','64'),
('JY26-7021','80','60','68'),
('JY26-7010','64','72','68'),
('JY26-7013','76','64','60'),
('JY26-7002','64','60','56'),
('JY26-7004','AB','AB','AB'),
('JY26-7012','AB','AB','AB'),
('JY26-7050','84','68','88'),
('JY26-7056','88','80','64'),
('JY26-7045','64','84','80'),
('JY26-7048','64','72','88'),
('JY26-7041','52','68','88'),
('JY26-7036','56','88','60'),
('JY26-7074','52','76','76'),
('JY26-7024','72','52','76'),
('JY26-7031','52','80','64'),
('JY26-7058','56','76','60'),
('JY26-7044','60','56','72'),
('JY26-7057','52','72','64'),
('JY26-7051','52','56','72'),
('JY26-7039','56','56','64'),
('JY26-7028','56','60','56'),
('JY26-7030','52','64','56'),
('JY26-7047','52','56','64'),
('JY26-7054','52','56','64'),
('JY26-7035','52','56','60'),
('JY26-7072','52','48','68'),
('JY26-7065','52','56','56'),
('JY26-7063','48','52','56'),
('JY26-7026','AB','AB','AB'),
('JY26-7037','AB','AB','AB'),
('JY26-7052','AB','AB','AB'),
('JY26-7038','88','72','92'),
('JY26-7069','72','88','76'),
('JY26-7025','80','60','92'),
('JY26-7059','80','68','74'),
('JY26-7064','84','60','68'),
('JY26-7029','76','68','64'),
('JY26-7046','72','56','64'),
('JY26-7049','68','64','60'),
('JY26-7040','72','56','60'),
('JY26-7066','68','56','64'),
('JY26-7073','56','72','60'),
('JY26-7042','72','56','56'),
('JY26-7060','68','52','64'),
('JY26-7032','68','52','60'),
('JY26-7027','56','48','72'),
('JY26-7053','60','52','64'),
('JY26-7062','60','56','60'),
('JY26-7071','44','48','84'),
('JY26-7061','56','52','60'),
('JY26-7068','68','52','48'),
('JY26-7033','48','52','60'),
('JY26-7043','56','48','56'),
('JY26-7034','48','44','60'),
('JY26-7070','48','44','60'),
('JY26-7067','40','44','44'),
('JY26-7055','40','40','44'),
('JY26-8014','96','92','92'),
('JY26-8011','96','84','96'),
('JY26-8001','92','80','96'),
('JY26-8003','84','96','68'),
('JY26-8007','96','84','64'),
('JY26-8004','84','72','80'),
('JY26-8010','88','60','88'),
('JY26-8006','84','60','88'),
('JY26-8013','76','68','84'),
('JY26-8018','72','72','80'),
('JY26-8008','80','76','60'),
('JY26-8020','76','44','96'),
('JY26-8016','80','76','56'),
('JY26-8002','80','52','76'),
('JY26-8019','72','64','72'),
('JY26-8015','76','68','60'),
('JY26-8005','68','68','64'),
('JY26-8012','88','56','56'),
('JY26-8009','AB','AB','AB'),
('JY26-8017','AB','AB','AB'),
('JY26-8022','96','76','92'),
('JY26-8021','96','80','80'),
('JY26-8043','84','72','84'),
('JY26-8048','92','60','84'),
('JY26-8024','100','64','68'),
('JY26-8049','84','68','80'),
('JY26-8066','96','60','76'),
('JY26-8052','92','60','76'),
('JY26-8047','72','68','76'),
('JY26-8027','92','52','68'),
('JY26-8026','84','52','68'),
('JY26-8025','56','68','76'),
('JY26-8038','88','56','56'),
('JY26-8033','88','52','56'),
('JY26-8023','80','56','56'),
('JY26-8032','84','56','52'),
('JY26-8035','80','56','56'),
('JY26-8040','68','60','64'),
('JY26-8044','76','52','52'),
('JY26-8030','68','56','52'),
('JY26-8036','68','48','60'),
('JY26-8045','60','56','52'),
('JY26-8029','56','56','52'),
('JY26-8054','56','56','52'),
('JY26-8046','52','52','56'),
('JY26-8028','AB','AB','AB'),
('JY26-8067','80','100','100'),
('JY26-8051','76','100','100'),
('JY26-8039','60','100','92'),
('JY26-8050','64','100','84'),
('JY26-8042','68','100','76'),
('JY26-8056','60','100','72'),
('JY26-8061','56','92','84'),
('JY26-8037','60','100','64'),
('JY26-8041','60','100','64'),
('JY26-8059','64','80','76'),
('JY26-8034','68','96','52'),
('JY26-8053','60','96','56'),
('JY26-8057','52','100','60'),
('JY26-8065','56','88','68'),
('JY26-8031','60','96','52'),
('JY26-8058','56','92','60'),
('JY26-8060','56','84','60'),
('JY26-8063','60','88','52'),
('JY26-8064','48','76','56'),
('JY26-8062','52','64','56'),
('JY26-8055','0','0','0'),
('JY26-9001','100','100','92'),
('JY26-9003','96','96','88'),
('JY26-9007','92','92','88'),
('JY26-9010','100','84','80'),
('JY26-9005','92','76','84'),
('JY26-9002','96','72','80'),
('JY26-9006','88','76','80'),
('JY26-9004','96','64','76'),
('JY26-9013','96','68','72'),
('JY26-9009','92','64','76'),
('JY26-9012','96','72','64'),
('JY26-9023','88','72','68'),
('JY26-9014','96','64','60'),
('JY26-9020','92','60','68'),
('JY26-9016','88','64','64'),
('JY26-9008','80','52','80'),
('JY26-9011','88','56','68'),
('JY26-9015','88','52','68'),
('JY26-9019','88','60','60'),
('JY26-9018','88','56','60'),
('JY26-9021','76','72','52'),
('JY26-9025','76','56','68'),
('JY26-9022','76','52','56'),
('JY26-9024','68','64','52'),
('JY26-9017','0','0','0'),
('JY26-9028','92','100','96'),
('JY26-9026','88','96','96'),
('JY26-9031','80','84','84'),
('JY26-9036','80','68','88'),
('JY26-9027','76','80','76'),
('JY26-9030','80','60','84'),
('JY26-9045','76','64','84'),
('JY26-9032','64','68','84'),
('JY26-9046','60','64','88'),
('JY26-9033','68','68','72'),
('JY26-9037','64','60','80'),
('JY26-9039','60','64','68'),
('JY26-9040','60','68','64'),
('JY26-9042','64','64','48'),
('JY26-9034','72','52','44'),
('JY26-9038','56','56','52'),
('JY26-9035','52','64','44'),
('JY26-9043','48','68','44'),
('JY26-9044','68','52','40'),
('JY26-9029','76','56','24'),
('JY26-9041','36','24','84'),
('JY26-9056','AB','AB','AB'),
('JY26-9053','76','60','88'),
('JY26-9047','70','60','84'),
('JY26-9048','84','64','60'),
('JY26-9051','56','52','68'),
('JY26-9049','68','48','52'),
('JY26-9054','52','56','52'),
('JY26-9050','52','56','48'),
('JY26-9055','48','56','44'),
('JY26-9052','AB','AB','AB');

-- 1) Unpivot: roll -> (student_id, class_id, subject, raw mark)
CREATE TEMP TABLE _jee8_u ON COMMIT DROP AS
WITH u AS (
  SELECT roll, 'MATHEMATICS'::text AS subj_name, mat AS v FROM _jee8_src
  UNION ALL SELECT roll, 'PHYSICS',             phy FROM _jee8_src
  UNION ALL SELECT roll, 'CHEMISTRY',           che FROM _jee8_src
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
FROM (SELECT DISTINCT u.class_id, u.subj_name FROM _jee8_u u WHERE u.class_id IS NOT NULL) x
WHERE NOT EXISTS (
  SELECT 1 FROM "Subject" s
   WHERE s."classId" = x.class_id
     AND ( (x.subj_name = 'MATHEMATICS' AND (upper(s.name) LIKE 'MATH%' OR upper(s.code) LIKE 'MAT%'))
        OR (x.subj_name = 'PHYSICS'     AND (upper(s.name) LIKE 'PHYSIC%' OR upper(s.code) LIKE 'PHY%'))
        OR (x.subj_name = 'CHEMISTRY'   AND (upper(s.name) LIKE 'CHEM%'  OR upper(s.code) LIKE 'CHE%')) )
);

-- 3) Resolve each (student, subject) -> real subject id
CREATE TEMP TABLE _jee8_rows ON COMMIT DROP AS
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
FROM _jee8_u u;

-- 4) Safety gate: abort the whole transaction if anything is still unresolved
DO $$
DECLARE
  miss_stu text;
  miss_sub text;
BEGIN
  SELECT string_agg(DISTINCT s.roll, ', ') INTO miss_stu
  FROM _jee8_src s
  WHERE NOT EXISTS (SELECT 1 FROM "Student" st WHERE st."rollNo" = s.roll);

  SELECT string_agg(DISTINCT r.roll || ':' || r.subj_name, ', ') INTO miss_sub
  FROM _jee8_rows r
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
  '748f25d3-3a54-47f7-97dd-b57e3e2a08cf',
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
FROM _jee8_rows r
WHERE r.subject_id IS NOT NULL
ON CONFLICT ("studentId", "examId", "subjectId") DO UPDATE
  SET "marksObtained" = EXCLUDED."marksObtained",
      "maxMarks"      = EXCLUDED."maxMarks",
      grade           = EXCLUDED.grade,
      remarks         = EXCLUDED.remarks;

-- 6) Verification
SELECT count(*) AS marks_rows_for_exam8
FROM "Mark" WHERE "examId" = '748f25d3-3a54-47f7-97dd-b57e3e2a08cf';

COMMIT;
