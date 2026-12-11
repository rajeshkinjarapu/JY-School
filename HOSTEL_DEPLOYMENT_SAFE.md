# 🔒 Safe Hostel Module Deployment

## ✅ 100% Data Safe Deployment

---

## Step 1: Backup Database (Optional but Recommended)

VPS లో:
```bash
# PostgreSQL backup
pg_dump -U postgres -d your_database > backup_$(date +%Y%m%d).sql
```

---

## Step 2: Run SQL Migration

### Option A: Using psql Command Line

```bash
# VPS లో database కి connect అవ్వండి
psql -U your_username -d your_database_name

# SQL file run చేయండి
\i /path/to/hostel_module_manual.sql

# లేదా direct గా
psql -U your_username -d your_database_name -f hostel_module_manual.sql
```

### Option B: Using Supabase Dashboard

1. Supabase Dashboard open చేయండి
2. SQL Editor కి వెళ్ళండి
3. `hostel_module_manual.sql` file content copy చేయండి
4. Paste చేసి "Run" click చేయండి

### Option C: Using pgAdmin

1. pgAdmin open చేయండి
2. Database select చేయండి
3. Tools → Query Tool
4. SQL file open చేయండి లేదా paste చేయండి
5. Execute (F5) click చేయండి

---

## Step 3: Verify Tables Created

```sql
-- Check all hostel tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_name LIKE 'Hostel%' OR table_name LIKE 'Mess%' OR table_name LIKE 'Visitor%' OR table_name LIKE 'Inventory%'
ORDER BY table_name;
```

Expected output (14 tables):
```
HostelAllocation
HostelAttendance
HostelBed
HostelComplaint
HostelFee
HostelGatePass
HostelInventory
HostelRoom
Hostel
InventoryIssue
MessAttendance
MessExpense
MessMenu
VisitorLog
```

---

## Step 4: Git Commit & Push

```bash
cd /root/JY-School

# Add files
git add backend/prisma/schema.prisma
git add backend/src/controllers/hostel.controller.ts
git add backend/src/controllers/hostelAllocation.controller.ts
git add backend/migrations/hostel_module_manual.sql
git add HOSTEL_MODULE_PROGRESS.md
git add HOSTEL_DEPLOYMENT_SAFE.md

# Commit
git commit -m "feat: Add Hostel Management Module - Database Schema & Controllers

- Add 14 database tables for hostel management
- Create hostel setup & allocation controllers
- Safe SQL migration (no data loss)
- Progress tracking document

Tables Added:
- Hostel, HostelRoom, HostelBed
- HostelAllocation, HostelAttendance
- HostelGatePass, HostelFee
- MessMenu, MessAttendance, MessExpense
- HostelComplaint, VisitorLog
- HostelInventory, InventoryIssue"

# Push
git push origin main
```

---

## Step 5: Regenerate Prisma Client

VPS లో:
```bash
cd /root/JY-School/backend

# Prisma client regenerate
npx prisma generate

# Backend restart
pm2 restart backend
```

---

## 🔍 Verification Checklist

After deployment:

✅ Check tables created:
```sql
SELECT COUNT(*) FROM "Hostel";
-- Should return 0 (empty table, no errors)
```

✅ Check indexes:
```sql
SELECT indexname FROM pg_indexes WHERE tablename = 'Hostel';
-- Should show all indexes
```

✅ Check foreign keys:
```sql
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_name LIKE 'Hostel%';
```

---

## 🚨 Rollback Plan (If Needed)

ఏదైనా issue వస్తే:

```sql
-- Drop only hostel tables (existing data untouched)
DROP TABLE IF EXISTS "InventoryIssue" CASCADE;
DROP TABLE IF EXISTS "HostelInventory" CASCADE;
DROP TABLE IF EXISTS "VisitorLog" CASCADE;
DROP TABLE IF EXISTS "HostelComplaint" CASCADE;
DROP TABLE IF EXISTS "MessExpense" CASCADE;
DROP TABLE IF EXISTS "MessAttendance" CASCADE;
DROP TABLE IF EXISTS "MessMenu" CASCADE;
DROP TABLE IF EXISTS "HostelFee" CASCADE;
DROP TABLE IF EXISTS "HostelGatePass" CASCADE;
DROP TABLE IF EXISTS "HostelAttendance" CASCADE;
DROP TABLE IF EXISTS "HostelAllocation" CASCADE;
DROP TABLE IF EXISTS "HostelBed" CASCADE;
DROP TABLE IF EXISTS "HostelRoom" CASCADE;
DROP TABLE IF EXISTS "Hostel" CASCADE;
```

---

## ✅ Safety Guarantees

1. ✅ **No existing tables modified**
2. ✅ **No existing data touched**
3. ✅ **Only NEW tables created**
4. ✅ **All foreign keys are optional (ON DELETE SET NULL or CASCADE only on new tables)**
5. ✅ **Can rollback anytime**
6. ✅ **Existing application continues working**

---

## 📊 What's Safe?

| Item | Status | Why |
|------|--------|-----|
| Student data | ✅ 100% Safe | No modifications |
| Teacher data | ✅ 100% Safe | No modifications |
| Fee data | ✅ 100% Safe | No modifications |
| Attendance data | ✅ 100% Safe | No modifications |
| Exam data | ✅ 100% Safe | No modifications |
| All existing tables | ✅ 100% Safe | No modifications |

---

## 🎯 Next Steps After Deployment

1. Test table creation
2. Create remaining controllers
3. Build frontend pages
4. Full integration testing

---

**మీ data పూర్తిగా safe! 🔒**
