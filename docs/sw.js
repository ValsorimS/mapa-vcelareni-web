const CACHE = "mapa-vcelareni-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["/", "/oblasti/", "/sezony/", "/kalendar/", "/situace/", "/zdravi/", "/hledat/", "/assets/style.css", "/assets/app.js", "/assets/search-data.js"])));
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
