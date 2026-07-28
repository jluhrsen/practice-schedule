const CACHE = "practice-v3";   // bump this string whenever you edit index.html
const SHELL = ["./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const url = e.request.url;
  // Schedule data: network-first (fresh when online, cached copy when not)
  if (url.includes("10gnR_FscarTUbJtWLoUqzxIHfN0D5Rb_VVupf692efM") || url.includes("/practice/schedule")) {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // App shell: cache-first (instant, offline)
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
