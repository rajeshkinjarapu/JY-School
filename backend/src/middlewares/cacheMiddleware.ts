import { Request, Response, NextFunction } from 'express';
import { getCurrentDbKey } from '../utils/prisma';

interface CacheEntry {
  data: any;
  timestamp: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const cacheMiddleware = (duration: number = CACHE_DURATION) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const dbKey = getCurrentDbKey();
    const userId = (req as any).user?.id || 'anon';
    const role = (req as any).user?.role || 'anon';
    const url = req.originalUrl || req.url;
    const key = `${dbKey}:${role}:${userId}:${url}`;

    const bypass = req.query?.refresh === 'true' || req.headers['x-bypass-cache'] === 'true';
    if (!bypass) {
      const cached = cache.get(key);
      if (cached && Date.now() - cached.timestamp < duration) {
        return res.json(cached.data);
      }
    }

    // Store original json function
    const originalJson = res.json.bind(res);

    // Override json function to cache successful responses only
    res.json = function (data: any) {
      if (res.statusCode < 400 && data && data.success !== false) {
        cache.set(key, {
          data,
          timestamp: Date.now(),
        });
      }
      return originalJson(data);
    };

    next();
  };
};

// Clear cache function (scoped to active tenant DB unless allTenants=true)
export const clearCache = (pattern?: string, allTenants = false) => {
  const dbPrefix = allTenants ? '' : `${getCurrentDbKey()}:`;

  if (!pattern) {
    if (allTenants) {
      cache.clear();
      return;
    }
    for (const key of cache.keys()) {
      if (key.startsWith(dbPrefix)) {
        cache.delete(key);
      }
    }
    return;
  }

  for (const key of cache.keys()) {
    if ((!dbPrefix || key.startsWith(dbPrefix)) && key.includes(pattern)) {
      cache.delete(key);
    }
  }
};

// Auto cleanup old cache every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (now - entry.timestamp > CACHE_DURATION * 2) {
      cache.delete(key);
    }
  }
}, 10 * 60 * 1000);
