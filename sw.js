const CACHE_NAME = 'class-portal-v1';
const ASSETS = ['/students.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', e => {
  if (e.request.url.includes('/students.html')) {
    e.respondWith(
      fetch(e.request).catch(() => caches.match('/students.html'))
    );
  }
});