// Çevrimdışı çalışma: ilk açılışta sayfa ve dosyaları telefona kaydeder, sonra internetsiz açılır.
// Yeni sürüm yayınlanınca CACHE adı değişir; eski kayıt silinir.
const CACHE = 'bilardo-mwz8qnhu'; // derlemede sürüm kimliğiyle değiştirilir (vite.config.ts)
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    // Derlemenin adı değişen dosyaları (assets/…): sayfadan okunur ve ilk açılışta kaydedilir
    const html = await (await fetch('./index.html', { cache: 'no-store' })).text();
    const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
    await c.addAll(assets);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Önce telefondaki kayıt; yoksa internet (ve kaydet). Sayfanın kendisi yalnız yeni sürüm kurulurken güncellenir:
  // böylece sayfa ile dosyaları her zaman aynı sürümden gelir ve internetsiz açılış bozulmaz.
  e.respondWith(
    caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && req.mode !== 'navigate') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : undefined))),
  );
});
