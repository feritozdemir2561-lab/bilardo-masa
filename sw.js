// Çevrimdışı çalışma: ilk açılışta sayfa ve dosyaları telefona kaydeder, sonra internetsiz açılır.
// Yeni sürüm yayınlanınca CACHE adı değişir; eski kayıt silinir.
const CACHE = 'bilardo-mx8ycooj'; // derlemede sürüm kimliğiyle değiştirilir (vite.config.ts)

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Sayfa TEK taze istekle alınır ve hem './' hem './index.html' olarak kaydedilir; dosya listesi de aynı sayfadan okunur.
    // (2026-11-29: sayfa ile dosya listesi ayrı isteklerle alınınca sunucu önbelleğindeki eski sayfa kaydedilip yeni dosyalarla
    // karışabiliyordu → beyaz/siyah ekran.)
    const res = await fetch('./index.html', { cache: 'no-store' });
    if (!res.ok) throw new Error('index.html ' + res.status);
    const html = await res.clone().text();
    await c.put('./index.html', res.clone());
    await c.put('./', res);
    const others = ['./manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
    // Sayfanın doğrudan istediği dosyalar + derlemenin bütün dosyaları (3D gibi sonradan yüklenen parçalar; vite.config.ts yazar)
    const listed = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
    const assets = [...new Set([...listed, ...["./assets/barlow-condensed-latin-600-normal-BFJEwTuo.woff","./assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2","./assets/great-vibes-latin-400-normal-BAZ173uY.woff","./assets/great-vibes-latin-400-normal-q5-78SH_.woff2","./assets/index-DIV3I8ux.js","./assets/index-DJt770GQ.css","./assets/play3d-DKL93t-b.js","./assets/portre-DIdLxwgn.jpg","./assets/salon-BtHGHVqR.js","./assets/sampiyon-BbtoHQWO.jpg","./assets/view3d-C3tjY8Hy.js","./assets/vurus-CnQX3gkY.jpg"]])];
    await Promise.all([...others, ...assets].map(async (u) => {
      const r = await fetch(u, { cache: 'reload' });
      if (!r.ok) throw new Error(u + ' ' + r.status);
      await c.put(u, r);
    }));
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
