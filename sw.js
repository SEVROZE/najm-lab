// Service worker minimal : réseau d'abord, cache en secours (pour l'installation sur l'écran d'accueil).
const CACHE = "najm-lab-v12";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(r => { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)).catch(()=>{}); return r; })
      .catch(() => caches.match(e.request))
  );
});
