#!/usr/bin/env bash
# ============================================================================
#  JY School ERP — Hourly DB Backup (Layer 2 : Automatic + Offsite)
#  - Every run   : pg_dump jy_school_db -> /root/backups/hourly/*.sql.gz
#  - Rotation    : keeps last KEEP_HOURS of hourly dumps
#  - Offsite     : once a day (02:xx hour) uploads latest dump to Google Drive
#  Install (see chat): cron entry  ->  0 * * * * /root/db_safety/02_backup_hourly.sh
# ============================================================================
set -uo pipefail

DB_NAME="jy_school_db"
DB_USER="postgres"
BACKUP_ROOT="/root/backups"
HOURLY_DIR="${BACKUP_ROOT}/hourly"
LOG="${BACKUP_ROOT}/backup.log"
KEEP_HOURS=72
RCLONE_REMOTE="drive_backup:JY_School_Backups/hourly"

mkdir -p "${HOURLY_DIR}" "${BACKUP_ROOT}"

TS="$(date +%Y-%m-%d_%H-%M-%S)"
FILE="${HOURLY_DIR}/jy_school_${TS}.sql.gz"

# --- 1) dump ---------------------------------------------------------------
if sudo -u "${DB_USER}" pg_dump "${DB_NAME}" | gzip > "${FILE}" && [ -s "${FILE}" ]; then
  SIZE="$(du -h "${FILE}" | cut -f1)"
  echo "$(date '+%F %T') OK   ${FILE} (${SIZE})" >> "${LOG}"
else
  echo "$(date '+%F %T') FAIL pg_dump ${DB_NAME}" >> "${LOG}"
  rm -f "${FILE}"
  exit 1
fi

# --- 2) rotation: drop hourly dumps older than KEEP_HOURS ------------------
find "${HOURLY_DIR}" -name 'jy_school_*.sql.gz' -type f -mmin +$((KEEP_HOURS * 60)) -delete 2>/dev/null || true

# --- 3) offsite upload once per day (at 02:xx) -----------------------------
if [ "$(date +%H)" = "02" ]; then
  if rclone copy "${FILE}" "${RCLONE_REMOTE}/" --no-traverse >> "${LOG}" 2>&1; then
    echo "$(date '+%F %T') OFFSITE OK   ${FILE}" >> "${LOG}"
  else
    echo "$(date '+%F %T') OFFSITE FAIL ${FILE}" >> "${LOG}"
  fi
fi

exit 0
