import React, { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster as SonnerToaster } from 'sonner';
import router from './router';
import { initNativeMobileApp } from './utils/mobileApp';
import { triggerHaptic } from './utils/haptics';
import { DataCache } from './services/dataCache';

const App: React.FC = () => {
  useEffect(() => {
    initNativeMobileApp();

    // Prefetch all core data in background immediately on app boot ONLY if logged in
    // This prevents unauthenticated public pages (like progress card view) from being redirected to login
    if (localStorage.getItem('accessToken')) {
      // Defer prefetching until 5s after boot and stagger requests with longer delay
      // Load only essential data first, then load heavy data later
      setTimeout(() => {
        // First wave: Essential data
        DataCache.staggeredPrefetch(['classes', 'subjects'], 1000);
        
        // Second wave: Heavy data after 3 more seconds
        setTimeout(() => {
          DataCache.staggeredPrefetch(['teachers', 'students', 'exams'], 1200);
        }, 3000);
      }, 5000);
    }

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'A' || target.closest('button') || target.closest('a'))) {
        triggerHaptic('light');
      }
    };

    window.addEventListener('click', handleGlobalClick, { passive: true });
    return () => window.removeEventListener('click', handleGlobalClick);
  }, []);

  return (
    <>
      <RouterProvider router={router} />
      <SonnerToaster position="top-right" richColors closeButton expand={false} />
    </>
  );
};

export default App;
