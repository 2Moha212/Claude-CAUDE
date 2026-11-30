"use client";

import { add, all, notify, remove } from "./idb";
import { getProfile } from "./data";
import { estimateKcal } from "./sport";
import { timeToMinutes } from "./dates";
import { isMovableSport } from "./events";
import type { ScheduleEvent, SessionCheck } from "./types";
import { walkSettings } from "./walk";

// Séance prévue « faite » ou « pas faite ». Foot / cardio faits → activité ajoutée (durée et kcal).

export const MISS_REASONS = ["Fatigue", "Cours / révisions", "Blessure / douleur", "Flemme", "Météo / salle fermée", "Autre"];

export const isCheckable = (e: Pick<ScheduleEvent, "type" | "title">) => isMovableSport(e);

export async function checksFor(date: string): Promise<SessionCheck[]> {
  return (await all("checks")).filter((c) => c.date === date);
}

/** Activité correspondant au créneau (foot salle / terrain, marche, course…), null pour la muscu. */
function activityType(e: Pick<ScheduleEvent, "type" | "title">): string | null {
  const t = e.title.toLowerCase();
  if (e.type === "foot") return /terrain|stade|11/.test(t) ? "foot_terrain" : "foot_salle";
  if (e.type === "muscu") return null;
  if (/marche/.test(t)) return "marche_inclinee";
  if (/course|footing|run/.test(t)) return "course";
  if (/v[ée]lo/.test(t)) return "velo";
  if (/hiit/.test(t)) return "hiit";
  return null;
}

export async function setCheck(e: ScheduleEvent, date: string, status: "fait" | "pas_fait", reason: string | null = null) {
  await clearCheck(e.id, date, false);
  let activityId: number | null = null;
  const type = status === "fait" ? activityType(e) : null;
  if (type) {
    const profile = await getProfile();
    const durationMin = Math.max(10, timeToMinutes(e.endTime) - timeToMinutes(e.startTime));
    const intensity = e.type === "foot" ? "moderee" : "moderee";
    activityId = await add("activities", {
      date,
      type,
      durationMin,
      intensity,
      distanceKm: null,
      notes: type === "marche_inclinee" ? `${walkSettings(profile).incline} % · ${walkSettings(profile).speed} km/h` : `Séance prévue : ${e.title}`,
      kcal: estimateKcal(type, intensity, durationMin, profile.weightKg, null, type === "marche_inclinee" ? walkSettings(profile) : undefined),
    });
  }
  await add("checks", { date, eventId: e.id, title: e.title, type: e.type, status, reason, activityId });
  notify();
}

export async function clearCheck(eventId: number, date: string, doNotify = true) {
  for (const c of (await all("checks")).filter((c) => c.date === date && c.eventId === eventId)) {
    if (c.activityId) await remove("activities", c.activityId);
    await remove("checks", c.id);
  }
  if (doNotify) notify();
}
