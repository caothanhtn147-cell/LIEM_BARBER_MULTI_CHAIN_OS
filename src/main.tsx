import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { HeritageErrorBoundary } from './components/HeritageErrorBoundary';
import './index.css';

// Register versioned app-shell service worker in production (never caches /api/* financial endpoints)
if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HeritageErrorBoundary>
      <App />
    </HeritageErrorBoundary>
  </React.StrictMode>
);
