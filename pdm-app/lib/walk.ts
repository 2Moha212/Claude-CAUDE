"use client";

import { all, notify, update } from "./idb";
import { getProfile } from "./data";
import { timeToMinutes, pad } from "./dates";
import type { Profile } from "./types";

// Réglages de la marche inclinée : appliqués aux créneaux du planning et au calcul des kcal.

export interface WalkSettings {
  incline: number; // %
  speed: number; // km/h
  duration: number; // min
}

export const DEFAULT_WALK: WalkSettings = { incline: 12, speed: 4, duration: 20 };

export function walkSettings(p: Profile): WalkSettings {
  return { incline: p.walkIncline ?? DEFAULT_WALK.incline, speed: p.walkSpeedKmh ?? DEFAULT_WALK.speed, duration: p.walkMin ?? DEFAULT_WALK.duration };
}

const fmt = (n: number) => String(n).replace(".", ",");
export const walkTitle = (w: WalkSettings) => `Marche inclinée ${w.duration} min (${fmt(w.incline)} %, ${fmt(w.speed)} km/h)`;
export const isWalkTitle = (t: string) => /^marche inclin/i.test(t);

/** Enregistre les réglages et met à jour les créneaux « Marche inclinée » du planning (titre et durée). */
export async function applyWalkSettings(w: WalkSettings) {
  const before = walkSettings(await getProfile());
  await update("profile", 1, { walkIncline: w.incline, walkSpeedKmh: w.speed, walkMin: w.duration });
  for (const e of await all("events")) {
    if (!isWalkTitle(e.title)) continue;
    const end = Math.min(23 * 60 + 59, timeToMinutes(e.startTime) + w.duration);
    await update("events", e.id, { title: walkTitle(w), endTime: `${pad(Math.floor(end / 60))}:${pad(end % 60)}` });
  }
  // Durée changée : on replace les séances et les trajets du planning automatique.
  const p = await getProfile();
  if (before.duration !== w.duration && p.planTo) await (await import("./planner")).generatePlan();
  notify();
}

/** Au premier lancement de cette version : réglages par défaut (12 %, 4 km/h, 20 min) appliqués aux créneaux. */
export async function migrateWalkDefaults() {
  const p = await getProfile();
  if (p.walkIncline == null) await applyWalkSettings(walkSettings(p));
}
