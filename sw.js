// Offline support. VERSION and FILES are written by tools/build.py.
const VERSION = "f9f23f77c1";
const FILES = ["./", "index.html", "style.css", "app.js", "srs.js", "manifest.webmanifest", "fonts/urbanist-latin-ext-wght-normal.woff2", "fonts/urbanist-latin-wght-normal.woff2", "icons/apple-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "data/2026-11.json", "data/every-year.json", "data/index.json"];
const PICS = ["img/2026-11-001-bali-jatra-gate-in-cuttack-w.webp", "img/2026-11-002-odisha-state-secretariat-bui.webp", "img/2026-11-003-indravati-reservoir-with-gre.webp", "img/2026-11-004-puri-beach-at-sunset.webp", "img/2026-11-005-convention-centre-of-ravensh.webp", "img/2026-11-006-postage-stamp-of-madhusudan.webp", "img/2026-11-007-bharat-mandapam-new-delhi.webp", "img/2026-11-008-a-large-battery-storage-site.webp", "img/2026-11-009-p-c-mahalanobis-the-statisti.webp", "img/2026-11-010-shenzhen-skyline-china.webp", "img/2026-11-011-justice-rajesh-bindal.webp", "img/2026-11-012-maquinez-palace-panaji-goa.webp", "img/2026-11-013-india-men-s-hockey-team-at-t.webp", "img/2026-11-014-india-playing-the-2018-saff.webp", "img/2026-11-015-m-john-harrison-the-author.webp", "img/2026-11-016-pralay-missile-launch-on-5-n.webp", "img/2026-11-017-old-harbour-of-antalya-turki.webp", "img/2026-11-018-bandra-worli-sea-link-and-mu.webp", "img/2026-11-019-birsa-munda.webp", "img/2026-11-020-main-gate-of-aiims-bhubanesw.webp", "img/y-adb.webp", "img/y-bimstec.webp", "img/y-cheraw.webp", "img/y-chromite.webp", "img/y-garuda-shakti.webp", "img/y-hemis.webp", "img/y-hornbill.webp", "img/y-interpol.webp", "img/y-konark-odissi.webp", "img/y-malabar.webp", "img/y-mitra-shakti.webp", "img/y-mongolia-flag.webp", "img/y-nalco.webp", "img/y-nepal-flag.webp", "img/y-oman-navy.webp", "img/y-opec.webp", "img/y-raja-swing.webp", "img/y-saarc.webp", "img/y-samaleswari.webp", "img/y-sangai.webp", "img/y-solar-alliance.webp", "img/y-surajkund.webp", "img/y-varuna.webp", "img/y-yudh-abhyas.webp"];
const PREFIX = "my-current-affairs-";   // only ever touch this app's own caches
const CACHE = PREFIX + VERSION;
const PIC_CACHE = PREFIX + "pictures";    // kept between updates, so pictures download only once

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))
));
// Pictures are saved a few at a time after the app itself is ready. A failed one is tried again next time.
let saving = null;
const savePics = () => saving ||= (async () => {
  const c = await caches.open(PIC_CACHE), want = new Set(PICS.map(p => new URL(p, self.registration.scope).href));
  const have = new Set((await c.keys()).map(r => r.url));
  for (const u of have) if (!want.has(u)) await c.delete(u);
  const todo = [...want].filter(u => !have.has(u));
  const next = async () => { for (let u; (u = todo.shift());) await c.add(u).catch(() => {}); };
  await Promise.all([next(), next(), next(), next()]);
})().finally(() => { saving = null; });
self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== PIC_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("message", e => { if (e.data === "update") self.skipWaiting(); if (e.data === "pictures") e.waitUntil(savePics()); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.includes("/img/")) return e.respondWith(caches.open(PIC_CACHE).then(async c => {
    const hit = await c.match(u.href); if (hit) return hit;
    const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(u.href, r.clone())); return r;
  }));
  e.respondWith(caches.open(CACHE).then(async c =>
    (await c.match(e.request, { ignoreSearch: true })) ||
    (e.request.mode === "navigate" && await c.match("index.html")) ||
    fetch(e.request)));
});
