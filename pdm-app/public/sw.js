// Service worker de PDM Tracker (scope : /Claude-CAUDE/pdm-app/). Changer VERSION à chaque déploiement si besoin.
const VERSION = "v10";
const CACHE = "pdm-" + VERSION;
const BASE = new URL(self.registration.scope).pathname; // "/Claude-CAUDE/pdm-app/"
const SHELL = ["", "nutrition/", "nutrition/scan/", "profil/", "frigo/", "sport/", "sport/seance/", "sport/exercice/", "planning/", "todo/", "coach/", "bilan/", "bus/", "spotify/", "progres/", "revisions/", "manifest.webmanifest", "icons/icon-192.png"].map((p) => BASE + p);

self.addEventListener("install", (e) => {
  // Pré-cache des pages : l'app fonctionne ensuite entièrement hors ligne.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("pdm-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  // Fichiers versionnés (_next/static) : cache d'abord.
  if (url.pathname.includes("/_next/static/") || url.pathname.includes("/icons/")) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Pages et données RSC : réseau d'abord (dernière version publiée), cache si hors ligne.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === "navigate" ? caches.match(BASE) : Response.error())),
      ),
  );
});

// Clic sur une notification de rappel : ouvre l'app sur l'onglet To-do.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(self.registration.scope));
      if (open) return open.focus();
      return self.clients.openWindow(BASE + "todo/?tab=rappels");
    }),
  );
});
