import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Register Service Worker for offline capabilities & zero downtime
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('[PLAKARA Service Worker] Yeni sürüm hazır, otomatik yenileniyor.');
  },
  onOfflineReady() {
    console.log('[PLAKARA Service Worker] Çevrimdışı ve kesintisiz çalışma modu devrede.');
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

