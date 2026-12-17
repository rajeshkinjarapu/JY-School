import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { getPhotoUrl } from '../utils/photo';
import type { GlobalVisualItem, VisualScopeId } from '../config/globalVisualsCatalog';

type VisualsByScope = Record<string, Record<string, GlobalVisualItem>>;

interface GlobalVisualsContextValue {
  visualsByScope: VisualsByScope;
  loading: boolean;
  refreshVisuals: () => Promise<void>;
  getScopeMap: (scope: VisualScopeId) => Record<string, GlobalVisualItem>;
  getItemVisualUrl: (scope: VisualScopeId, key: string) => string;
  saveScopeVisuals: (scope: VisualScopeId, items: GlobalVisualItem[]) => Promise<void>;
  resetScopeVisuals: (scope: VisualScopeId) => Promise<void>;
}

const EMPTY_SCOPE_MAP: Record<string, GlobalVisualItem> = {};

const GlobalVisualsContext = createContext<GlobalVisualsContextValue | undefined>(undefined);

const normalizeRawPayload = (raw: Record<string, any> | null | undefined): VisualsByScope => {
  const out: VisualsByScope = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [scope, list] of Object.entries(raw)) {
    const scopeMap: Record<string, GlobalVisualItem> = {};
    if (Array.isArray(list)) {
      for (const item of list) {
        if (item && typeof item.key === 'string' && typeof item.customImageUrl === 'string' && item.customImageUrl.trim()) {
          scopeMap[item.key] = {
            key: item.key,
            customImageUrl: item.customImageUrl.trim(),
            showBadge: Boolean(item.showBadge),
            displayMode: item.displayMode === 'icon-only' ? 'icon-only' : 'full-card',
          };
        }
      }
    }
    out[scope] = scopeMap;
  }
  return out;
};

export const GlobalVisualsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const tenantScope = user?.tenant?.id || user?.tenant?.schoolCode || 'primary';
  const cacheKey = `jy_global_visuals_v1_${tenantScope}`;

  const [visualsByScope, setVisualsByScope] = useState<VisualsByScope>(() => {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        return normalizeRawPayload(JSON.parse(raw));
      }
    } catch { }
    return {};
  });
  const [loading, setLoading] = useState(false);

  const persistCache = useCallback(
    (nextMap: VisualsByScope) => {
      try {
        const serializable: Record<string, GlobalVisualItem[]> = {};
        for (const [scope, map] of Object.entries(nextMap)) {
          serializable[scope] = Object.values(map);
        }
        localStorage.setItem(cacheKey, JSON.stringify(serializable));
      } catch { }
    },
    [cacheKey]
  );

  const refreshVisuals = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res: any = await api.get('/api/settings/visuals');
      const rawVisuals = res?.data?.visuals || {};
      const normalized = normalizeRawPayload(rawVisuals);
      setVisualsByScope(normalized);
      persistCache(normalized);
    } catch {
      // Keep cached visuals if network fails
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, persistCache]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        setVisualsByScope(normalizeRawPayload(JSON.parse(raw)));
      } else {
        setVisualsByScope({});
      }
    } catch {
      setVisualsByScope({});
    }
  }, [cacheKey]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshVisuals();
    }
  }, [isAuthenticated, refreshVisuals]);

  const getScopeMap = useCallback(
    (scope: VisualScopeId): Record<string, GlobalVisualItem> => visualsByScope[scope] || EMPTY_SCOPE_MAP,
    [visualsByScope]
  );

  const getItemVisualUrl = useCallback(
    (scope: VisualScopeId, key: string): string => {
      const rawUrl = visualsByScope[scope]?.[key]?.customImageUrl;
      if (!rawUrl) return '';
      return getPhotoUrl(rawUrl) || rawUrl;
    },
    [visualsByScope]
  );

  const saveScopeVisuals = useCallback(
    async (scope: VisualScopeId, items: GlobalVisualItem[]) => {
      const res: any = await api.put(`/api/settings/visuals/${scope}`, { items });
      const saved: GlobalVisualItem[] = Array.isArray(res?.data?.items) ? res.data.items : items;
      setVisualsByScope((prev) => {
        const scopeMap: Record<string, GlobalVisualItem> = {};
        for (const item of saved) {
          if (item.customImageUrl?.trim()) {
            scopeMap[item.key] = item;
          }
        }
        const next = { ...prev, [scope]: scopeMap };
        persistCache(next);
        return next;
      });
    },
    [persistCache]
  );

  const resetScopeVisuals = useCallback(
    async (scope: VisualScopeId) => {
      await api.delete(`/api/settings/visuals/${scope}`);
      setVisualsByScope((prev) => {
        const next = { ...prev };
        delete next[scope];
        persistCache(next);
        return next;
      });
    },
    [persistCache]
  );

  const value = useMemo(
    () => ({
      visualsByScope,
      loading,
      refreshVisuals,
      getScopeMap,
      getItemVisualUrl,
      saveScopeVisuals,
      resetScopeVisuals,
    }),
    [visualsByScope, loading, refreshVisuals, getScopeMap, getItemVisualUrl, saveScopeVisuals, resetScopeVisuals]
  );

  return <GlobalVisualsContext.Provider value={value}>{children}</GlobalVisualsContext.Provider>;
};

export const useGlobalVisuals = (): GlobalVisualsContextValue => {
  const ctx = useContext(GlobalVisualsContext);
  if (!ctx) {
    throw new Error('useGlobalVisuals must be used within a GlobalVisualsProvider');
  }
  return ctx;
};

export const useModuleVisuals = (scope: VisualScopeId) => {
  const { getScopeMap, getItemVisualUrl } = useGlobalVisuals();
  const scopeMap = getScopeMap(scope);
  const getCustomUrl = useCallback((key: string) => getItemVisualUrl(scope, key), [getItemVisualUrl, scope]);
  return { scopeMap, getCustomUrl };
};
