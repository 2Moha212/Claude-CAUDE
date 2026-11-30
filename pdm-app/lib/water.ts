"use client";

import { add, all, notify, remove, update } from "./idb";
import { nowTime, toDayString } from "./dates";
import type { Profile, WaterLog } from "./types";

// Suivi de l'eau : objectif ≈ 35 ml/kg + 500 ml par heure de sport, ajout rapide, rythme conseillé dans la journée.

export const QUICK = [
  { ml: 250, label: "Verre", icon: "🥛" },
  { ml: 500, label: "Bouteille", icon: "🧴" },
  { ml: 750, label: "Gourde", icon: "🍶" },
] as const;

/** Objectif du jour : réglage perso, sinon 35 ml/kg + 500 ml par heure de sport prévue/faite. */
export function waterGoal(profile: Profile, sportMinutes = 75) {
  if (profile.waterGoalMl) return profile.waterGoalMl;
  return Math.round((profile.weightKg * 35 + (sportMinutes / 60) * 500) / 50) * 50;
}

/** Quantité qu'on devrait avoir bue à cette heure (réparti de 7 h à 22 h). */
export function expectedNow(goal: number, now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60;
  const frac = Math.min(1, Math.max(0, (h - 7) / 15));
  return Math.round((goal * frac) / 50) * 50;
}

export async function addWater(ml: number, date = toDayString()) {
  if (!ml || ml <= 0) return;
  await add("water", { date, time: nowTime(), ml: Math.round(ml) });
  notify();
}

export async function deleteWater(id: number) {
  await remove("water", id);
  notify();
}

export async function undoLastWater(date = toDayString()) {
  const last = (await all("water")).filter((w) => w.date === date).sort((a, b) => b.id - a.id)[0];
  if (last) await deleteWater(last.id);
}

export async function setWaterGoal(ml: number | null) {
  await update("profile", 1, { waterGoalMl: ml && ml > 0 ? ml : null });
  notify();
}

export async function waterForDay(date: string): Promise<{ logs: WaterLog[]; total: number }> {
  const logs = (await all("water")).filter((w) => w.date === date).sort((a, b) => a.time.localeCompare(b.time));
  return { logs, total: logs.reduce((a, w) => a + w.ml, 0) };
}

export async function waterHistory(days: string[]) {
  const logs = await all("water");
  return days.map((d) => ({ d, total: logs.filter((w) => w.date === d).reduce((a, w) => a + w.ml, 0) }));
}

export const fmtL = (ml: number) => (ml >= 1000 ? `${(ml / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} L` : `${ml} ml`);
