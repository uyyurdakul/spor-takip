// Çevrimdışı çalışma + güncelleme. SURUM derleme sırasında değişir; değişince eski önbellek silinir.
const SURUM = '__SURUM__';
const KABUK = `kabuk-${SURUM}`;
const MEDYA = 'medya-v1'; // görsel/video/yazı tipi: sürümden bağımsız, ilk görüşte önbelleğe alınır

self.addEventListener('install', e => {
  e.waitUntil(caches.open(KABUK).then(c => c.addAll(['./', 'index.html', 'manifest.webmanifest', 'ikon/ikon-192.png', 'aydinlatma.html'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(adlar => Promise.all(adlar.filter(a => a.startsWith('kabuk-') && a !== KABUK).map(a => caches.delete(a))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    // ağ önce: yeni sürüm hemen gelsin; ağ yoksa önbellekten aç
    e.respondWith(fetch(r).then(y => { const k = y.clone(); caches.open(KABUK).then(c => c.put('index.html', k)); return y; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // video aralık isteği (Range) önbellekten doğru dönmez: doğrudan ağa bırak, yoksa tamamını sun
  if (r.headers.has('range')) { e.respondWith(caches.match(r.url).then(m => m || fetch(r))); return; }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(y => {
    if (y.ok && /\/(g|yazi)\//.test(r.url)) { const k = y.clone(); caches.open(MEDYA).then(c => c.put(r, k)); }
    return y;
  })));
});
