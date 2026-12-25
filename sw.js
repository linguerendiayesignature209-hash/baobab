// Service worker Baobab Élan : fonctionnement hors connexion.
// À CHAQUE MISE À JOUR de l'application, change le numéro de VERSION ci-dessous.
const VERSION = "br27-v33";
const FILES = ["./", "index.html", "config.js", "manifest.webmanifest", "confidentialite.html",
  "baobab-hero.jpg", "vision.js", "auth.js", "vision.css", "etape1.jpg", "etape2.jpg", "etape3.jpg", "etape4.jpg", "icon-192.png", "icon-512.png", "maskable-512.png", "apple-touch-icon.png",
  "poppins-400.woff", "poppins-500.woff", "poppins-700.woff", "lora.woff", "lora-italic.woff"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request.url, { cache: "no-cache" }).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
