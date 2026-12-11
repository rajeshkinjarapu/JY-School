# VPS Deployment Instructions

## 🚀 VPS లో Deploy చేయడానికి Steps

### 1. VPS కి SSH Connect చేయండి

```bash
ssh username@your-vps-ip
# లేదా
ssh root@your-vps-ip
```

### 2. Project Directory కి వెళ్ళండి

```bash
cd /path/to/your/project/JY-School
# Example: cd /var/www/jy-school
```

### 3. Latest Code Pull చేయండి

```bash
# Check current status
git status

# Stash any local changes (if needed)
git stash

# Pull latest code from main branch
git pull origin main

# If you stashed changes, apply them back
git stash pop
```

### 4. Backend Dependencies Install చేయండి

```bash
cd backend

# Install new dependencies (compression package added)
npm install

# Generate Prisma client
npm run prisma:generate

# Build the backend
npm run build
```

### 5. Frontend Build చేయండి

```bash
cd ../frontend

# Install dependencies (if any new)
npm install

# Build optimized production bundle
npm run build
```

### 6. Backend Server Restart చేయండి

#### Option A: PM2 ఉపయోగిస్తే

```bash
cd ../backend

# Restart backend server
pm2 restart jy-school-backend

# Check logs
pm2 logs jy-school-backend --lines 50

# Check status
pm2 status
```

#### Option B: Systemd Service ఉపయోగిస్తే

```bash
# Restart service
sudo systemctl restart jy-school-backend

# Check status
sudo systemctl status jy-school-backend

# Check logs
sudo journalctl -u jy-school-backend -n 50 -f
```

#### Option C: Manual Start (Dev mode - NOT for production)

```bash
cd backend
npm run dev
```

### 7. Frontend Serve చేయండి

#### Nginx Configuration

Frontend build files (`/frontend/dist`) Nginx static hosting చేస్తోంది అనుకుంటే:

```bash
# Copy new build to nginx directory
sudo cp -r frontend/dist/* /var/www/jy-school-frontend/

# Restart nginx
sudo systemctl restart nginx

# Check nginx status
sudo systemctl status nginx
```

#### Nginx Config Example:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend static files
    location / {
        root /var/www/jy-school-frontend;
        try_files $uri $uri/ /index.html;
        
        # Enable gzip compression
        gzip on;
        gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
        gzip_comp_level 6;
        gzip_min_length 1000;
    }

    # Backend API proxy
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Uploads proxy
    location /uploads {
        proxy_pass http://localhost:5000;
    }
}
```

### 8. Verify Deployment

```bash
# Check if backend is running
curl http://localhost:5000/api/health

# Should return: {"status":"ok","timestamp":"..."}

# Check nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Check backend logs (PM2)
pm2 logs jy-school-backend --lines 100
```

### 9. Performance Verification

Browser లో మీ website open చేసి Chrome DevTools (F12) తెరిచి:

1. **Network Tab** లో చూడండి:
   - API responses లో `Content-Encoding: gzip` header ఉండాలి
   - Response sizes చిన్నవిగా ఉండాలి
   - Load time తక్కువగా ఉండాలి

2. **Console** లో errors లేదా warnings చూడండి

3. **Performance Tab** లో page load metrics చూడండి

### 10. Testing Checklist

✅ Login working
✅ Dashboard loading < 2 seconds
✅ Student list loading quickly
✅ Classes page loading quickly
✅ Forms page working
✅ No console errors
✅ API responses have gzip compression
✅ Cached responses are fast (< 50ms)

## 🔧 Troubleshooting

### Backend not starting:

```bash
# Check port is not already in use
sudo lsof -i :5000

# Kill process if needed
sudo kill -9 <PID>

# Check environment variables
cat backend/.env

# Check database connection
cd backend
npx prisma studio
```

### Frontend not loading:

```bash
# Check nginx config syntax
sudo nginx -t

# Reload nginx
sudo nginx -s reload

# Check file permissions
ls -la /var/www/jy-school-frontend/
```

### Compression not working:

```bash
# Verify compression middleware is loaded
# Check backend logs for any errors

# Test compression with curl
curl -H "Accept-Encoding: gzip" -I http://your-domain.com/api/classes
# Should show: Content-Encoding: gzip
```

### Cache not working:

```bash
# Cache is in-memory, so restart will clear it
# First request will be slow, second request should be fast

# Monitor response times in backend logs
pm2 logs jy-school-backend | grep "GET /api"
```

## 📊 Expected Performance After Deployment

| Metric | Before | After | Status |
|--------|--------|-------|--------|
| Initial Load | 8-10s | 4-5s | ✅ 50% faster |
| Dashboard | 3-4s | 1-2s | ✅ 60% faster |
| API Response | 200-500ms | 50-150ms | ✅ 70% faster |
| Data Transfer | 100% | 30-40% | ✅ 60% reduction |

## 🔄 Rollback Plan (ఏదైనా issue వస్తే)

```bash
# Go to project directory
cd /path/to/JY-School

# Check previous commits
git log --oneline -n 10

# Rollback to previous commit
git reset --hard <previous-commit-hash>

# Rebuild
cd backend && npm run build
cd ../frontend && npm run build

# Restart services
pm2 restart all
sudo systemctl restart nginx
```

## 📝 Notes

1. **Backup Database** before deployment:
   ```bash
   cd backend
   npx prisma db push --preview-feature
   # Or export database
   pg_dump -U your_user your_database > backup_$(date +%Y%m%d).sql
   ```

2. **Monitor Logs** after deployment for 10-15 minutes

3. **Cache Clearing**: Cache clear అవుతుంది server restart చేసినప్పుడు (in-memory cache)

4. **Compression**: Browser cache కూడా clear చేయండి testing కోసం (Ctrl+Shift+Delete)

## 🎯 Auto-Deployment Script (Optional)

Create a deployment script:

```bash
#!/bin/bash
# deploy.sh

echo "🚀 Starting deployment..."

# Navigate to project
cd /var/www/jy-school

# Pull latest code
echo "📥 Pulling latest code..."
git pull origin main

# Backend
echo "🔨 Building backend..."
cd backend
npm install
npm run build

# Frontend
echo "🎨 Building frontend..."
cd ../frontend
npm install
npm run build

# Copy frontend build
echo "📦 Copying frontend build..."
sudo cp -r dist/* /var/www/jy-school-frontend/

# Restart services
echo "♻️  Restarting services..."
pm2 restart jy-school-backend
sudo systemctl restart nginx

echo "✅ Deployment completed!"
echo "🔍 Checking status..."
pm2 status
sudo systemctl status nginx

echo "📊 Recent logs:"
pm2 logs jy-school-backend --lines 20 --nostream
```

Make it executable:
```bash
chmod +x deploy.sh
```

Run deployment:
```bash
./deploy.sh
```
