const CACHE = 'expense-tracker-2026.12.08.1'; // รูปแบบ ปปปป.ดด.วว.ลำดับแก้ในวันนั้น
const ASSETS = ['./', './index.html', './styles.css', './app.js', './slip-parser.js', './manifest.json', './icon.svg',
  '../shared/sync.js', '../shared/sync-core.js', '../shared/firebase-config.js', '../shared/i18n.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('expense-tracker-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// network-first so edits show up during development; falls back to cache offline
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // ไม่ยุ่งกับการเชื่อมต่อ Firestore/Google login แคชเฉพาะไฟล์แอปและ Firebase SDK
  const u = new URL(e.request.url);
  if (u.origin !== location.origin && !u.href.startsWith('https://www.gstatic.com/firebasejs/')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
