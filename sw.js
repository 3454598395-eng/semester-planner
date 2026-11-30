// 离线缓存：预缓存核心静态资源，实现断网可用
const CACHE_NAME = 'semester-planner-v17';
const PRECACHE = [
  './',
  './index.html',
  './css/styles.css',
  './js/main.js',
  './js/store.js',
  './js/util.js',
  './js/ui.js',
  './js/views/today.js',
  './js/views/schedule.js',
  './js/views/agenda.js',
  './js/views/countdown.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // 同源 GET 资源写入缓存
        if (response.ok && new URL(event.request.url).origin === self.location.origin) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
