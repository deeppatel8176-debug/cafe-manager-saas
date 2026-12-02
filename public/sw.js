// Minimal network-first Service Worker for Cafe OS Desktop PWA installability
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Always use live network for real-time POS & multi-tenant cloud sync
  event.respondWith(fetch(event.request));
});
