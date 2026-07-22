const CACHE = "mapa-vcelareni-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["/mapa-vcelareni-web/", "/mapa-vcelareni-web/oblasti/", "/mapa-vcelareni-web/sezony/", "/mapa-vcelareni-web/kalendar/", "/mapa-vcelareni-web/zacatecnik/", "/mapa-vcelareni-web/situace/", "/mapa-vcelareni-web/zdravi/", "/mapa-vcelareni-web/prednasky/", "/mapa-vcelareni-web/overit/", "/mapa-vcelareni-web/pokryti/", "/mapa-vcelareni-web/hledat/", "/mapa-vcelareni-web/assets/style.css", "/mapa-vcelareni-web/assets/app.js", "/mapa-vcelareni-web/assets/search-data.js"])));
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
