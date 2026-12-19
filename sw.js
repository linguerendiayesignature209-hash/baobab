// Service worker BIG RESET : fonctionnement hors connexion. Change VERSION à chaque mise à jour.
const VERSION = "br27-v3";
const FILES = ["./", "index.html", "config.js", "manifest.webmanifest", "confidentialite.html",
  "icon-192.png", "icon-512.png", "maskable-512.png", "apple-touch-icon.png", "lora.woff", "lora-italic.woff"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(FILES.map(f => c.add(f))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
