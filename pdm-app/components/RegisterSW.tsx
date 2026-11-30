"use client";

import { useEffect } from "react";
import { BASE } from "@/lib/basePath";

export default function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      // Scope limité à /Claude-CAUDE/pdm-app/ : n'interfère pas avec l'appli d'audit à la racine.
      // Demande au navigateur de ne pas effacer les données de l'appli (IndexedDB) en cas de manque de place.
      navigator.storage?.persist?.().catch(() => null);
      navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }).catch(() => null);
    }
  }, []);
  return null;
}
