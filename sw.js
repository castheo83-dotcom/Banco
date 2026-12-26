/*
 * 📲 LE SERVICE WORKER DE L'APPLI WEB : Banco installé sur l'écran d'accueil se joue aussi sans
 * connexion. Enregistré par src/main.tsx, seulement sur la version web publiée (https, hors localhost).
 *   · la PAGE : le réseau d'abord (une mise à jour arrive au lancement suivant), le cache hors ligne ;
 *   · les fichiers HACHÉS (assets/…) : le cache d'abord, ils ne changent jamais sous le même nom ;
 *   · le reste (icônes, manifeste) : le cache tout de suite, rafraîchi en arrière-plan.
 */
const CACHE = 'banco-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

const garder = (req, rep) => {
  if (rep && rep.ok && rep.type === 'basic') {
    const copie = rep.clone();
    caches.open(CACHE).then((c) => c.put(req, copie));
  }
  return rep;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
        .then((rep) => garder(req, rep))
        .catch(() => caches.match(req).then((r) => r || caches.match(self.registration.scope))),
    );
    return;
  }
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((rep) => garder(req, rep))));
    return;
  }
  e.respondWith(
    caches.match(req).then((enCache) => {
      const frais = fetch(req)
        .then((rep) => garder(req, rep))
        .catch(() => enCache);
      return enCache || frais;
    }),
  );
});
