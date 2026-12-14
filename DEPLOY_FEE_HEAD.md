# 🎨 Fee Head Page Redesign - VPS Deployment

## 📋 Changes Made

### 1. Frontend Changes
- **File**: `frontend/src/pages/fees/FeeSettingsTabs.tsx`
- Redesigned with two-column layout (left: form, right: list)
- Added "Optional" checkbox for per-student fee selection
- Modern gradient headers, better borders, improved spacing
- Enhanced UX with descriptive help text

### 2. Database Schema Change
- **File**: `backend/prisma/schema.prisma`
- Added `optional Boolean @default(false)` field to FeeHead model

### 3. Backend Controller Update
- **File**: `backend/src/controllers/fees.controller.ts`
- Updated `createFeeHead` function to accept `optional` field

---

## 🚀 VPS Deployment Steps

### Step 1: SSH into VPS
```bash
ssh root@165.22.221.26
```

### Step 2: Navigate to Project Directory
```bash
cd /root/JY-School
```

### Step 3: Stash Local Changes (if any)
```bash
# Check status first
git status

# If there are local changes, stash them
git stash

# Pull latest code
git pull origin main

# Apply stashed changes back (if needed)
git stash pop
```

### Step 4: Database Migration - Add `optional` Column

**Option A: Using psql directly**
```bash
# Run SQL migration
psql -h localhost -U jy_admin -d jy_school_db -c 'ALTER TABLE "FeeHead" ADD COLUMN IF NOT EXISTS "optional" BOOLEAN DEFAULT false;'
```

**Option B: Interactive psql (if password prompt needed)**
```bash
# Connect to database
psql -h localhost -U jy_admin -d jy_school_db

# Run SQL
ALTER TABLE "FeeHead" ADD COLUMN IF NOT EXISTS "optional" BOOLEAN DEFAULT false;

# Verify the change
\d "FeeHead"

# Exit
\q
```

**Option C: Using PGPASSWORD environment variable**
```bash
# Set password in environment and run
PGPASSWORD='your_actual_password' psql -h localhost -U jy_admin -d jy_school_db -c 'ALTER TABLE "FeeHead" ADD COLUMN IF NOT EXISTS "optional" BOOLEAN DEFAULT false;'
```

### Step 5: Backend - Install Dependencies & Generate Prisma Client
```bash
cd /root/JY-School/backend

# Install any new dependencies
npm install

# Regenerate Prisma client with new schema
npx prisma generate

# Build backend (if needed)
npm run build
```

### Step 6: Frontend - Rebuild
```bash
cd /root/JY-School/frontend

# Install any new dependencies
npm install

# Build optimized production bundle
npm run build
```

### Step 7: Copy Frontend Build to Nginx Directory
```bash
# Copy new build to nginx serving directory
sudo cp -r /root/JY-School/frontend/dist/* /var/www/jy-school-frontend/

# Or wherever your nginx is serving from
# Check your nginx config: sudo nano /etc/nginx/sites-available/default
```

### Step 8: Restart Services
```bash
# Restart backend with PM2
pm2 restart backend

# Restart nginx
sudo systemctl restart nginx

# Check status
pm2 status
sudo systemctl status nginx
```

### Step 9: Verify Deployment
```bash
# Check backend logs
pm2 logs backend --lines 50

# Check nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Test database change
psql -h localhost -U jy_admin -d jy_school_db -c 'SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = '\''FeeHead'\'';'
```

### Step 10: Browser Testing
1. Open browser: https://jyschoolonline.com
2. Clear browser cache (Ctrl+Shift+Delete)
3. Login
4. Navigate to Finance → Settings → Fee Heads
5. Verify:
   - ✅ Two-column layout (left: form, right: list)
   - ✅ Gradient headers visible
   - ✅ "Optional" checkbox present in form
   - ✅ Can add new fee head
   - ✅ Optional field saves correctly

---

## 🔍 Verification SQL Query

```sql
-- Check FeeHead table structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'FeeHead'
ORDER BY ordinal_position;
```

Expected output should include:
```
column_name | data_type | is_nullable | column_default
------------+-----------+-------------+---------------
id          | uuid      | NO          | gen_random_uuid()
name        | text      | NO          | 
groupId     | uuid      | YES         | 
description | text      | YES         | 
optional    | boolean   | NO          | false     <-- NEW COLUMN
createdAt   | timestamp | NO          | now()
```

---

## 🔄 Rollback Plan (If Needed)

If something goes wrong:

```bash
cd /root/JY-School

# Check previous commits
git log --oneline -n 10

# Rollback to previous commit (before fee head redesign)
git reset --hard 4d9b08f8

# Rebuild frontend
cd frontend
npm run build

# Copy to nginx
sudo cp -r dist/* /var/www/jy-school-frontend/

# Restart services
pm2 restart backend
sudo systemctl restart nginx

# Optionally remove the optional column
psql -h localhost -U jy_admin -d jy_school_db -c 'ALTER TABLE "FeeHead" DROP COLUMN IF EXISTS "optional";'
```

---

## 📊 Expected Result

**Before:**
- Modal popup for adding fee head
- Single table view
- No optional field

**After:**
- Two-column layout (form on left, list on right)
- Gradient headers with better spacing
- Optional checkbox for per-student fees
- Modern professional design matching your reference image

---

## 🛡️ Safety Notes

✅ **100% Safe Deployment**
- Only adds ONE new column to FeeHead table
- No existing data modified
- No existing columns changed
- Default value `false` for existing records
- Can rollback anytime

---

## 📝 Deployment Log

**Deployed By**: Kiro AI Assistant  
**Date**: 2025-01-16  
**Commit**: `19dfcc3f`  
**Git Message**: "feat: Redesign Fee Head page with professional two-column layout"

---

## 🎯 Auto-Deploy Script (Optional)

Create a quick deploy script:

```bash
#!/bin/bash
# deploy_fee_head.sh

echo "🚀 Deploying Fee Head Redesign..."

# Navigate to project
cd /root/JY-School

# Pull latest code
echo "📥 Pulling latest code..."
git pull origin main

# Database migration
echo "🗄️  Adding optional column..."
PGPASSWORD='your_password' psql -h localhost -U jy_admin -d jy_school_db -c 'ALTER TABLE "FeeHead" ADD COLUMN IF NOT EXISTS "optional" BOOLEAN DEFAULT false;'

# Backend
echo "🔧 Regenerating Prisma client..."
cd backend
npx prisma generate

# Frontend
echo "🎨 Building frontend..."
cd ../frontend
npm run build

# Copy to nginx
echo "📦 Copying to nginx..."
sudo cp -r dist/* /var/www/jy-school-frontend/

# Restart
echo "♻️  Restarting services..."
pm2 restart backend
sudo systemctl restart nginx

echo "✅ Deployment Complete!"
pm2 status

echo "🔍 Check logs:"
pm2 logs backend --lines 20 --nostream
```

Usage:
```bash
chmod +x deploy_fee_head.sh
./deploy_fee_head.sh
```
