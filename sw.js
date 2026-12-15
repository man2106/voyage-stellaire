// Cache hors ligne : l'app et ses bibliothèques
const CACHE = "voyage-stellaire-v22";
const ASSETS = [
  "./", "index.html", "solar.js", "sky.js", "nebulae.js", "descriptions.js", "info.js", "view.js", "tonight.js", "timeline.js", "closeup.js", "situation.js", "constellations.js", "data/constellations.json", "data/sky.json", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js",
  ...["shaders/CopyShader.js", "shaders/LuminosityHighPassShader.js", "postprocessing/EffectComposer.js", "postprocessing/RenderPass.js",
    "postprocessing/ShaderPass.js", "postprocessing/UnrealBloomPass.js"].map(f => "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/" + f),
];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // fichiers de l'app : réseau d'abord, pour que la page et ses scripts soient toujours de la même version
  if (e.request.mode === "navigate" || url.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match("index.html"))));
    return;
  }
  // bibliothèques (versions figées) : cache d'abord
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
