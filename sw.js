// Offline support. VERSION and FILES are written by tools/build.py.
const VERSION = "b01627cedf";
const FILES = ["./", "index.html", "style.css", "app.js", "srs.js", "manifest.webmanifest", "fonts/figtree-latin-ext-wght-normal.woff2", "fonts/figtree-latin-wght-normal.woff2", "fonts/lora-latin-ext-wght-normal.woff2", "fonts/lora-latin-wght-normal.woff2", "icons/apple-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "data/2026-11.json", "data/index.json"];
const PREFIX = "my-current-affairs-";   // only ever touch this app's own caches
const CACHE = PREFIX + VERSION;

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("message", e => { if (e.data === "update") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    (await c.match(e.request, { ignoreSearch: true })) ||
    (e.request.mode === "navigate" && await c.match("index.html")) ||
    fetch(e.request)));
});
