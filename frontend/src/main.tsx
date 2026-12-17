import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, idbPersister } from './utils/queryClient';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AcademicYearProvider } from './contexts/AcademicYearContext';
import { GlobalVisualsProvider } from './contexts/GlobalVisualsContext';
import { Toaster } from 'react-hot-toast';

import { registerSW } from 'virtual:pwa-register';
import { Capacitor } from '@capacitor/core';

const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('New content available. Reload?')) {
      updateSW(true);
    }
  },
});

let isSuperAdmin = false;
try {
  const token = localStorage.getItem('accessToken');
  if (token) {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.role === 'SUPER_ADMIN') {
      isSuperAdmin = true;
    }
  }
} catch (e) {
  // Ignore decode errors
}

const isDesktop = window.innerWidth > 1024;
const isFastModeEnabled = isDesktop || isSuperAdmin;

if (Capacitor.isNativePlatform()) {
  document.body.classList.add('is-native');
}

// Handle Vite dynamic import errors (e.g. after a new deployment)
window.addEventListener('vite:preloadError', (event: any) => {
  event?.preventDefault?.();
  const key = 'vite_preload_retry';
  const lastTime = sessionStorage.getItem(key);
  const now = Date.now();

  // Prevent infinite loops within 6 seconds
  if (lastTime && now - parseInt(lastTime, 10) < 6000) {
    console.error("Vite preload error after retry. The chunk is still missing.");
    return;
  }
  sessionStorage.setItem(key, now.toString());

  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete('retry_preload');

  const reloadApp = () => {
    window.location.replace(cleanUrl.toString());
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister();
      }
      if ('caches' in window) {
        caches.keys().then((names) => {
          for (const name of names) caches.delete(name);
          reloadApp();
        }).catch(reloadApp);
      } else {
        reloadApp();
      }
    }).catch(reloadApp);
  } else {
    reloadApp();
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: idbPersister }}>
      <ThemeProvider>
        <AuthProvider>
          <AcademicYearProvider>
            <GlobalVisualsProvider>
              <App />
              <Toaster position="top-right" reverseOrder={false} />
            </GlobalVisualsProvider>
          </AcademicYearProvider>
        </AuthProvider>
      </ThemeProvider>
    </PersistQueryClientProvider>
  </React.StrictMode>
);
