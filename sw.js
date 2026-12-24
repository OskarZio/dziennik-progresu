// Offline support: app files are served network-first so updates show up right away,
// with the cached copy as the fallback when the gym has no signal.
const CACHE = "dp-v22";
const SHELL = ["./", "index.html", "app.js?v=22", "config.js", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-maskable.png",
  "vendor/supabase.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Supabase API and storage calls always go to the network.
  if (url.hostname.endsWith("supabase.co")) return;
  e.respondWith(
    // GitHub Pages lets browsers reuse files for 10 minutes, which mixed a new page with an old app.js: always ask the server.
    (url.origin === location.origin ? fetch(req, { cache: "no-cache" }) : fetch(req)).then(res => {
      if (res.ok && (url.origin === location.origin || url.hostname.includes("jsdelivr") || url.hostname.includes("gstatic") || url.hostname.includes("googleapis"))) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    // Only page loads fall back to the app shell; a missing script must fail as a script, not arrive as HTML.
    }).catch(() => caches.match(req).then(r => r || (req.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
