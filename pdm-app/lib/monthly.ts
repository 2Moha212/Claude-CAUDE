"use client";

import { all } from "./idb";
import { groupOf } from "./exercises";
import { e1rm } from "./sport";
import { addDays, daysBetween, toDayString } from "./dates";

// Volume conseillé en hypertrophie : ~10 à 20 séries efficaces par muscle et par semaine.
const MAIN = ["Pectoraux", "Dos", "Épaules", "Biceps", "Triceps", "Quadriceps", "Ischios", "Fessiers", "Mollets", "Abdos"];

export const monthKey = (day: string) => day.slice(0, 7);
export function shiftMonth(key: string, n: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export const monthLabel = (key: string) => new Date(`${key}-01T12:00:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

export interface MonthStats {
  key: string;
  sessions: number;
  sets: number;
  volume: number;
  prs: { name: string; weightKg: number; reps: number; date: string }[];
  groups: { group: string; sets: number; perWeek: number }[];
  progress: { name: string; before: number; now: number; pct: number }[];
  prev: { sessions: number; sets: number; volume: number };
  weeks: number;
  advice: string[];
}

export async function monthStats(key: string): Promise<MonthStats> {
  const [workouts, sets, exercises] = await Promise.all([all("workouts"), all("sets"), all("exercises")]);
  const exName = new Map(exercises.map((e) => [e.id, e.name]));
  // Groupe précis de la bibliothèque si possible ; sinon le groupe saisi (« Jambes » → quadriceps).
  const exGroup = new Map(
    exercises.map((e) => {
      const g = groupOf(e.name);
      return [e.id, MAIN.includes(g) ? g : e.muscleGroup === "Jambes" ? "Quadriceps" : MAIN.includes(e.muscleGroup) ? e.muscleGroup : "autre"];
    }),
  );
  const wDate = new Map(workouts.map((w) => [w.id, w.date]));

  const inMonth = (k: string) => {
    const ws = workouts.filter((w) => monthKey(w.date) === k);
    const ids = new Set(ws.map((w) => w.id));
    return { ws, ss: sets.filter((s) => ids.has(s.workoutId)) };
  };
  const cur = inMonth(key);
  const prevKey = shiftMonth(key, -1);
  const prev = inMonth(prevKey);
  const vol = (ss: typeof sets) => ss.reduce((a, s) => a + s.weightKg * s.reps, 0);

  // Semaines écoulées dans le mois (mois en cours : jusqu'à aujourd'hui).
  const today = toDayString();
  const first = `${key}-01`;
  const last = addDays(`${shiftMonth(key, 1)}-01`, -1);
  const end = today < last && today >= first ? today : last;
  const weeks = Math.max(1, (daysBetween(first, end) + 1) / 7);

  const byGroup = new Map<string, number>();
  for (const s of cur.ss) {
    const g = exGroup.get(s.exerciseId) ?? "Autre";
    byGroup.set(g, (byGroup.get(g) ?? 0) + 1);
  }
  const groups = MAIN.map((g) => ({ group: g, sets: byGroup.get(g) ?? 0, perWeek: (byGroup.get(g) ?? 0) / weeks })).sort((a, b) => b.sets - a.sets);

  // Progression : meilleur 1RM estimé du mois vs avant ce mois, par exercice.
  const best = (ss: typeof sets) => {
    const m = new Map<number, number>();
    for (const s of ss) if (s.weightKg > 0) m.set(s.exerciseId, Math.max(m.get(s.exerciseId) ?? 0, e1rm(s.weightKg, s.reps)));
    return m;
  };
  const before = best(sets.filter((s) => (wDate.get(s.workoutId) ?? "") < first));
  const now = best(cur.ss);
  const progress = [...now]
    .filter(([id]) => before.has(id))
    .map(([id, v]) => ({ name: exName.get(id) ?? "?", before: before.get(id)!, now: v, pct: ((v - before.get(id)!) / before.get(id)!) * 100 }))
    .sort((a, b) => b.pct - a.pct);

  const prs = cur.ss
    .filter((s) => s.isPR)
    .map((s) => ({ name: exName.get(s.exerciseId) ?? "?", weightKg: s.weightKg, reps: s.reps, date: wDate.get(s.workoutId) ?? "" }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const advice: string[] = [];
  if (cur.ws.length === 0) advice.push("Aucune séance notée ce mois-ci : démarre tes séances depuis l'accueil pour les suivre.");
  else {
    const low = groups.filter((g) => g.perWeek < 6 && !["Mollets", "Abdos"].includes(g.group));
    const high = groups.filter((g) => g.perWeek > 22);
    if (low.length) advice.push(`Muscles un peu oubliés : ${low.map((g) => g.group).join(", ")} (moins de 6 séries / semaine). Vise au moins 10 séries par semaine pour qu'ils grossissent.`);
    if (high.length) advice.push(`Beaucoup de volume sur ${high.map((g) => g.group).join(", ")} (> 22 séries / semaine) : au-delà, tu récupères moins bien sans gagner plus.`);
    const stalled = progress.filter((p) => p.pct <= 0).slice(0, 3);
    if (stalled.length) advice.push(`Pas de progrès sur ${stalled.map((p) => p.name).join(", ")} : vérifie ton sommeil et tes calories, ou change de fourchette de reps pendant 3-4 semaines.`);
    const top = progress.filter((p) => p.pct > 0).slice(0, 2);
    if (top.length) advice.push(`Belle progression sur ${top.map((p) => `${p.name} (+${p.pct.toFixed(0)} %)`).join(" et ")} 💪`);
    if (cur.ws.length / weeks < 3) advice.push(`${(cur.ws.length / weeks).toFixed(1).replace(".", ",")} séance(s) par semaine : 4 à 5 séances régulières suffisent largement, l'important est la constance.`);
    if (!advice.length) advice.push("Mois équilibré : continue la surcharge progressive (+1 rep ou +2,5 kg dès que tu touches le haut de la fourchette).");
  }

  return {
    key,
    sessions: cur.ws.length,
    sets: cur.ss.length,
    volume: vol(cur.ss),
    prs,
    groups,
    progress,
    prev: { sessions: prev.ws.length, sets: prev.ss.length, volume: vol(prev.ss) },
    weeks,
    advice,
  };
}
