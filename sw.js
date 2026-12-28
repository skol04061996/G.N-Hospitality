const CACHE_NAME = "gn-hosp-pwa-v58";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./delivery.js",
  "./scrapbook.css",
  "./scrapbook.js",
  "./notices.js",
  "./favicon.svg",
  "./assets/logo.png",
  "./assets/logo-mark.png",
  "./assets/nye-2026-poster.jpg",
  "./assets/hero.jpg",
  "./assets/cloud9.jpg",
  "./assets/cloud9-floor.jpg",
  "./assets/cloud9-lounge.jpg",
  "./assets/cloud9-foyer.jpg",
  "./assets/cloud9-art.jpg",
  "./assets/navras.jpg",
  "./assets/navras-dining.jpg",
  "./assets/navras-hall.jpg",
  "./assets/navras-interior.jpg",
  "./assets/navras-counter.jpg",
  "./assets/navras-sign.jpg",
  "./assets/banquet.jpg",
  "./assets/banquet-catering.jpg",
  "./assets/banquet-stage.jpg",
  "./assets/menu/tandoori-chicken.jpg",
  "./assets/menu/paneer-tikka.jpg",
  "./assets/menu/dahi-kebab.jpg",
  "./assets/menu/chilli-chicken.jpg",
  "./assets/menu/crispy-veg.jpg",
  "./assets/menu/paneer-chilli.jpg",
  "./assets/menu/papad.jpg",
  "./assets/menu/fish-starter.jpg",
  "./assets/menu/soup-veg.jpg",
  "./assets/menu/soup-chicken.jpg",
  "./assets/menu/fried-rice.jpg",
  "./assets/menu/noodles.jpg",
  "./assets/menu/steamed-rice.jpg",
  "./assets/menu/dal.jpg",
  "./assets/menu/paneer-curry.jpg",
  "./assets/menu/veg-curry.jpg",
  "./assets/menu/chicken-curry.jpg",
  "./assets/menu/egg-curry.jpg",
  "./assets/menu/fish-prawn-curry.jpg",
  "./assets/menu/roti-naan.jpg",
  "./assets/menu/salad.jpg",
  "./assets/menu/momo.jpg",
  "./assets/menu/breakfast-eggs.jpg",
  "./assets/menu/sandwich-puri.jpg",
  "./assets/menu/mocktail.jpg",
  "./assets/menu/cocktail.jpg",
  "./assets/menu/dessert.jpg",
  "./assets/menu/biryani.jpg",
  "./assets/menu/chaat-roll.jpg",
  "./assets/menu/tea-coffee.jpg",
  "./attendance.html",
  "./admin.html",
  "./id_cards.html",
  "./qr_generator.html",
  "./qrcode.min.js",
  "./manifest.json",
  "./attendance-manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const hasSecretQr = url.searchParams.has("qr");

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200 && !hasSecretQr) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req, { ignoreSearch: true });
        if (cached) return cached;
        if (req.mode === "navigate") {
          const isAtt = /\/(attendance|admin)\.html$/.test(url.pathname) ||
            url.searchParams.has("admin") || url.searchParams.has("outlet") || hasSecretQr;
          return caches.match(isAtt ? "./attendance.html" : "./index.html");
        }
        return Response.error();
      })
  );
});
