/* Mise en cache de l'appli pour un usage hors ligne. Changer VERSION à chaque mise à jour. */
const VERSION = "v3";
const CACHE = "entrainement-" + VERSION;
const FICHIERS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/notation.js",
  "js/export.js",
  "js/app.js",
  "data/matieres.js",
  "data/audit.js",
  "data/compta-generale.js",
  "data/compta-approfondie.js",
  "data/fiscalite.js",
  "data/controle-gestion.js",
  "data/droit.js",
  "vendor/jspdf.umd.min.js",
  "vendor/jspdf.plugin.autotable.min.js",
  "vendor/xlsx.full.min.js",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Réseau d'abord (pour recevoir les nouveaux exercices), cache si hors ligne. */
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // L'appli PDM Tracker (/pdm-app/) a son propre service worker : on ne l'intercepte pas.
  if (url.pathname.includes("/pdm-app/")) return;
  e.respondWith(
    fetch(e.request)
      .then((rep) => {
        const copie = rep.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copie));
        return rep;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
