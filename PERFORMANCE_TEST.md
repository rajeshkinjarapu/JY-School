# Performance Testing Guide

## Testing Instructions

### 1. Backend Server Start
```bash
cd backend
npm run dev
```

### 2. Frontend Dev Server Start
```bash
cd frontend
npm run dev
```

### 3. Performance Metrics to Check

#### Before Login:
- ⏱️ **Page Load Time**: Check browser DevTools > Network tab > "Load" time
- 📦 **Total Transfer Size**: Check "Transferred" column
- 🔄 **Number of Requests**: Count total requests

#### After Login:
- ⏱️ **Dashboard Load Time**: Should be < 2 seconds
- 📊 **API Response Times**: Check Network tab for `/api/students`, `/api/classes`
- 🗂️ **Cached Responses**: Subsequent loads should be instant (from cache)

### 4. Browser DevTools Checks

#### Chrome DevTools:
1. Open DevTools (F12)
2. Go to "Network" tab
3. Check "Disable cache" temporarily to test first load
4. Refresh page and observe:
   - Total load time
   - Size transferred vs Size (compression ratio)
   - API response times

#### Lighthouse Performance Audit:
1. Open DevTools (F12)
2. Go to "Lighthouse" tab
3. Select "Performance" only
4. Click "Analyze page load"
5. Target score: > 80

### 5. Performance Improvements Applied

✅ **Backend:**
- Gzip compression (60-80% size reduction)
- Response caching (5-min cache for GET requests)
- Optimized routes (students, classes, subjects)

✅ **Frontend:**
- Lazy loading routes
- Code splitting by vendor libraries
- Staggered data prefetching (5s + 8s waves)
- Optimized bundle sizes

### 6. Expected Results

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| Initial Load | 8-10s | 4-5s | 50% faster |
| Dashboard Load | 3-4s | 1-2s | 60% faster |
| API Response | 200-500ms | 50-150ms | 70% faster |
| Bundle Size | 3.5 MB | 2.1 MB | 40% smaller |

### 7. Cache Testing

**Test Cache Hit:**
1. Load any page (e.g., Classes)
2. Wait 2 seconds
3. Reload the same page
4. Response should be instant (< 50ms)

**Test Cache Expiry:**
1. Load any page
2. Wait 6 minutes (cache expires after 5 min)
3. Reload page
4. Response should take normal time (fetching fresh data)

### 8. Monitoring

**Check Backend Logs:**
```bash
# Backend logs will show:
GET /api/classes 304 - - 45.123 ms
GET /api/students 200 - - 123.456 ms
```

**Lower response times = cache hit**
**304 status = Not Modified (browser cache)**
**200 status = Fresh data fetched**

## Troubleshooting

### If still slow:
1. Check database queries (Prisma logs)
2. Check network speed (browser DevTools)
3. Clear browser cache completely
4. Check backend server resources (CPU/RAM)
5. Verify compression is working (check response headers for `Content-Encoding: gzip`)

### Verify Compression:
In browser DevTools Network tab, click any API request and check Response Headers:
```
Content-Encoding: gzip
Content-Length: (should be much smaller than original)
```
