/* Prizma service worker — telefona "ana ekrana ekle" ile kurulabilmesi için.
   Yalnızca bu sitenin kendi dosyalarını (uygulama kabuğu) önbelleğe alır.
   Her zaman önce ağdan dener, ağ yoksa son kopyayı açar: güncellemeler anında gelir.
   GitHub (veri), CDN (grafik kütüphanesi) gibi başka adreslere giden isteklere dokunmaz. */
const CACHE = "prizma-kabuk-v1";
const KABUK = [
  "./",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(KABUK)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // GitHub API / raw / CDN: tarayıcı normal şekilde halleder

  if (req.mode === "navigate") {
    // Sayfa: her açılışta sunucudan tazelik kontrolü; ağ yoksa son kopya.
    e.respondWith(
      fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
        .then((res) => {
          if (res.ok) { const kopya = res.clone(); caches.open(CACHE).then((c) => c.put("./", kopya)); }
          return res;
        })
        .catch(() => caches.match("./"))
    );
    return;
  }

  // Diğer kendi dosyalarımız (ikon, manifest): önce ağ, olmazsa önbellek.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const kopya = res.clone(); caches.open(CACHE).then((c) => c.put(req, kopya)); }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
