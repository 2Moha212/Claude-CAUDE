"use client";

import { useEffect } from "react";
import { detectSleepOnOpen, markHidden } from "@/lib/sleep";
import { ensureReady } from "@/lib/seed";

/** Note quand l'app passe en arrière-plan et, à la réouverture le matin, propose la nuit estimée. */
export default function SleepWatcher() {
  useEffect(() => {
    ensureReady().then(detectSleepOnOpen).catch(() => null);
    const onVis = () => {
      if (document.visibilityState === "hidden") markHidden();
      else detectSleepOnOpen().catch(() => null);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", markHidden);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", markHidden);
    };
  }, []);
  return null;
}
