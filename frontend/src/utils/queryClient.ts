import { QueryClient } from '@tanstack/react-query';
import { get, set, del } from 'idb-keyval';

export const REACT_QUERY_IDB_KEY = 'react-query-cache';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 1000 * 60 * 2, // 2 minutes — prevents unnecessary refetches on navigation
      gcTime: 1000 * 60 * 60 * 24, // 24 hours
    },
  },
});

export const idbPersister = {
  persistClient: async (client: any) => {
    await set(REACT_QUERY_IDB_KEY, client);
  },
  restoreClient: async () => {
    return await get(REACT_QUERY_IDB_KEY);
  },
  removeClient: async () => {
    await del(REACT_QUERY_IDB_KEY);
  },
};

export const clearReactQueryPersistence = (): void => {
  try {
    queryClient.clear();
  } catch {}
  del(REACT_QUERY_IDB_KEY).catch(() => {});
};
