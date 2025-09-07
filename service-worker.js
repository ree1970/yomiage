
const CACHE_NAME = 'pdf-tts-cache-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  // CDN依存ファイルもキャッシュ（初回取得後はオフライン可）
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.6.82/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.6.82/pdf.worker.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // 同一オリジン or CDN のみキャッシュ優先
  const cacheFirst = ASSETS.some(a => url.href === new URL(a, self.location.origin).href || a.startsWith('https://cdnjs.cloudflare.com'));
  if (cacheFirst) {
    e.respondWith(
      caches.match(e.request).then(res => res || fetch(e.request).then(resp => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        return resp;
      }))
    );
  } else {
    e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
  }
});
