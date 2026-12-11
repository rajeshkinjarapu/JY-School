-- ============================================================================
--  JY School ERP — RECYCLE BIN (Layer 1 : Instant Delete Recovery)
--  Purpose : Every DELETE (including FK CASCADE deletes) on any critical table
--            is automatically snapshotted into safety.deleted_rows_audit with
--            the full row data + who/when. Nothing is ever truly lost.
--  Recovery: SELECT safety.restore_deleted(<audit_id>);
--  Run as  : postgres superuser (psql -U postgres -d jy_school_db -f 01_recycle_bin.sql)
--  Safe    : Idempotent — can be run multiple times.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS safety;

-- ---------------------------------------------------------------------------
-- 1) Audit / recycle-bin table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS safety.deleted_rows_audit (
  id          BIGSERIAL   PRIMARY KEY,
  table_name  TEXT        NOT NULL,
  row_pk      TEXT,
  row_data    JSONB       NOT NULL,
  db_user     TEXT        NOT NULL DEFAULT current_user,
  app_user    TEXT,
  client_addr TEXT,
  txid        BIGINT,
  deleted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  restored_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_deleted_audit_table_time
  ON safety.deleted_rows_audit (table_name, deleted_at DESC);

CREATE INDEX IF NOT EXISTS idx_deleted_audit_restored
  ON safety.deleted_rows_audit (restored_at);

-- ---------------------------------------------------------------------------
-- 2) Generic capture function (runs BEFORE every DELETE)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION safety.capture_delete()
RETURNS TRIGGER AS $$
DECLARE
  pk_col TEXT;
  pk_val TEXT;
  jb     JSONB := to_jsonb(OLD);
BEGIN
  -- find the primary-key column (first one) for a readable row_pk reference
  SELECT a.attname INTO pk_col
  FROM pg_index i
  JOIN pg_attribute a
    ON a.attrelid = i.indrelid AND a.attnum = ANY (i.indkey)
  WHERE i.indrelid = TG_RELID AND i.indisprimary
  ORDER BY array_position(i.indkey, a.attnum)
  LIMIT 1;

  IF pk_col IS NOT NULL THEN
    pk_val := jb ->> pk_col;
  END IF;

  INSERT INTO safety.deleted_rows_audit
    (table_name, row_pk, row_data, db_user, app_user, client_addr, txid)
  VALUES
    (TG_TABLE_NAME, pk_val, jb, current_user,
     current_setting('app.current_user', true),
     inet_client_addr()::text,
     txid_current());

  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- 3) Attach the trigger to every critical table
--    (child tables are included so FK CASCADE deletes are captured too)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  t        TEXT;
  tbl_list TEXT[] := ARRAY[
    'Class', 'Student', 'Teacher', 'Subject', 'ClassSubjectTeacher',
    'Attendance', 'Exam', 'ExamTemplate', 'Mark', 'Timetable',
    'TimetableConfig', 'TimetableHistory', 'Substitute',
    'FeeGroup', 'FeeHead', 'FeeStructure', 'FeePayment', 'FeeConcession', 'FeeDiscount',
    'SlipTest', 'SlipTestMark', 'ExamPlan', 'ExamAnswerKey',
    'Vehicle', 'TransportRoute', 'RouteStop', 'StudentTransport',
    'TransportStaff', 'TransportFuelLog', 'TransportMaintenanceLog',
    '_ClassToExam'
  ];
BEGIN
  FOREACH t IN ARRAY tbl_list LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = t
    ) THEN
      EXECUTE format('DROP TRIGGER IF EXISTS trg_safety_capture_delete ON public.%I', t);
      EXECUTE format(
        'CREATE TRIGGER trg_safety_capture_delete
         BEFORE DELETE ON public.%I
         FOR EACH ROW EXECUTE FUNCTION safety.capture_delete()', t);
      RAISE NOTICE 'Protected: %', t;
    ELSE
      RAISE NOTICE 'Skipped (not found): %', t;
    END IF;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 4) One-call restore function  →  SELECT safety.restore_deleted(<audit_id>);
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION safety.restore_deleted(p_audit_id BIGINT)
RETURNS TEXT AS $$
DECLARE
  rec safety.deleted_rows_audit;
BEGIN
  SELECT * INTO rec
  FROM safety.deleted_rows_audit
  WHERE id = p_audit_id;

  IF NOT FOUND THEN
    RETURN 'ERROR: audit id ' || p_audit_id || ' not found';
  END IF;

  IF rec.restored_at IS NOT NULL THEN
    RETURN 'ERROR: audit id ' || p_audit_id || ' was already restored at ' || rec.restored_at;
  END IF;

  EXECUTE format(
    'INSERT INTO public.%I SELECT * FROM jsonb_populate_record(NULL::public.%I, $1)',
    rec.table_name, rec.table_name
  ) USING rec.row_data;

  UPDATE safety.deleted_rows_audit
     SET restored_at = now()
   WHERE id = p_audit_id;

  RETURN 'OK: restored 1 row into ' || rec.table_name || ' (audit id ' || p_audit_id || ')';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- 5) Handy view — see recent deletions & whether they were restored
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW safety.recent_deletions AS
SELECT id,
       table_name,
       row_pk,
       db_user,
       deleted_at,
       restored_at,
       (restored_at IS NULL) AS can_restore
FROM safety.deleted_rows_audit
ORDER BY deleted_at DESC;

-- ---------------------------------------------------------------------------
-- 6) Done
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  RAISE NOTICE '=== Recycle Bin installed. Test with: SELECT * FROM safety.recent_deletions LIMIT 20; ===';
END $$;
