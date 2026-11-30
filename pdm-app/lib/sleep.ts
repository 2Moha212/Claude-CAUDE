"use client";

import { add, all, get, notify, put, remove, update } from "./idb";
import { addDays, isoDayOfWeek, pad, timeToMinutes, toDayString } from "./dates";
import { getEventsForDay } from "./data";
import type { Profile, SleepLog } from "./types";

// Suivi du sommeil : boutons « je dors / réveillé », estimation automatique d'après l'inactivité de l'app la nuit,
// heure d'alarme pour fixer le réveil, conseils d'après le planning du lendemain.

const K_HIDDEN = "pdm-last-hidden";
const K_BED = "pdm-sleep-started";
const K_PENDING = "pdm-sleep-pending";
const K_NAP = "pdm-nap-started"; // {at, target}

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* stockage indisponible */
    }
  },
};

export const toLocal = (d: Date) => `${toDayString(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fromLocal = (s: string) => {
  const [date, time] = s.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, mi);
};
export const durationMin = (l: Pick<SleepLog, "bedAt" | "wakeAt">) => Math.max(0, Math.round((fromLocal(l.wakeAt).getTime() - fromLocal(l.bedAt).getTime()) / 60_000));
export const fmtDuration = (min: number) => `${Math.floor(min / 60)} h ${pad(min % 60)}`;

export function alarmFor(profile: Profile, day: string): string | null {
  const weekend = isoDayOfWeek(day) >= 6;
  return (weekend ? profile.alarmWeekend : profile.alarmWeek) ?? null;
}

// ---------- Boutons ----------

export function startSleep() {
  ls.set(K_BED, toLocal(new Date()));
  ls.set(K_PENDING, null);
  notify();
}

export function sleepStartedAt(): string | null {
  return ls.get(K_BED);
}

export async function endSleep(quality: number | null = null) {
  const bedAt = ls.get(K_BED);
  ls.set(K_BED, null);
  if (!bedAt) return null;
  const wake = new Date();
  return saveSleep({ bedAt, wakeAt: toLocal(wake), quality, source: "bouton", note: null });
}

export function cancelSleep() {
  ls.set(K_BED, null);
  notify();
}

// ---------- Enregistrement ----------

export const isNap = (l: Pick<SleepLog, "kind">) => l.kind === "sieste";

export async function saveSleep(l: Omit<SleepLog, "id" | "date"> & { id?: number }) {
  const date = l.wakeAt.slice(0, 10);
  const nap = isNap(l);
  if (durationMin(l) < (nap ? 5 : 30) || durationMin(l) > (nap ? 4 * 60 : 16 * 60)) return null;
  // Une seule nuit par jour de réveil : on remplace (les siestes s'ajoutent sans rien remplacer).
  const existing = nap ? undefined : (await all("sleep")).find((s) => s.date === date && s.id !== l.id && !isNap(s));
  if (existing) await remove("sleep", existing.id);
  let id: number;
  const { id: existingId, ...rest } = l;
  if (existingId) {
    await put("sleep", { ...rest, id: existingId, date } as SleepLog);
    id = existingId;
  } else id = await add("sleep", { ...rest, date }); // sans « id: undefined », refusé par IndexedDB
  ls.set(K_PENDING, null);
  notify();
  return id;
}

export async function deleteSleep(id: number) {
  await remove("sleep", id);
  notify();
}

export async function setSleepSettings(patch: Partial<Pick<Profile, "sleepTargetH" | "alarmWeek" | "alarmWeekend">>) {
  await update("profile", 1, patch);
  notify();
}

// ---------- Estimation automatique (inactivité de l'app la nuit) ----------

/** À appeler quand l'app passe en arrière-plan. */
export function markHidden() {
  ls.set(K_HIDDEN, String(Date.now()));
}

export interface SleepEstimate {
  bedAt: string;
  wakeAt: string;
  reason: string;
}

/**
 * À l'ouverture : si l'app n'a pas servi pendant au moins 3 h et que cette pause couvre la nuit,
 * on propose une nuit « dernière utilisation → alarme (ou ouverture) ».
 */
export async function detectSleepOnOpen() {
  const hidden = Number(ls.get(K_HIDDEN) ?? 0);
  if (!hidden || ls.get(K_BED)) return;
  const now = new Date();
  const from = new Date(hidden);
  const gapH = (now.getTime() - hidden) / 3_600_000;
  if (gapH < 3 || gapH > 16) return;
  const bedH = from.getHours();
  const overNight = (bedH >= 20 || bedH < 5) && now.getHours() >= 4 && now.getHours() < 14;
  if (!overNight) return;
  const wakeDay = toDayString(now);
  if ((await all("sleep")).some((s) => s.date === wakeDay && !isNap(s))) return;
  const profile = await get("profile", 1);
  const alarm = profile ? alarmFor(profile, wakeDay) : null;
  let wake = now;
  let reason = "première ouverture de l'app ce matin";
  if (alarm) {
    const [h, m] = alarm.split(":").map(Number);
    const a = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
    if (a > from && a <= now) {
      wake = a;
      reason = `ton alarme de ${alarm}`;
    }
  }
  const est: SleepEstimate = { bedAt: toLocal(from), wakeAt: toLocal(wake), reason };
  ls.set(K_PENDING, JSON.stringify(est));
  notify();
}

export function pendingEstimate(): SleepEstimate | null {
  try {
    return JSON.parse(ls.get(K_PENDING) ?? "null");
  } catch {
    return null;
  }
}

export function dismissEstimate() {
  ls.set(K_PENDING, null);
  notify();
}

// ---------- Conseils et statistiques ----------

export interface SleepAdvice {
  day: string;
  firstEvent: { title: string; time: string } | null;
  wake: string;
  bed: string;
}

/** Réveil conseillé demain : 45 min avant le premier créneau (trajet compris), sinon l'alarme ; coucher = réveil − objectif. */
export async function adviceForTomorrow(profile: Profile): Promise<SleepAdvice> {
  const now = new Date();
  // Après minuit et avant 5 h, « demain » = aujourd'hui.
  const day = now.getHours() < 5 ? toDayString(now) : addDays(toDayString(now), 1);
  const events = (await getEventsForDay(day)).filter((e) => e.type !== "repas" && e.type !== "revision");
  const first = events[0] ?? null;
  const target = (profile.sleepTargetH ?? 8) * 60;
  let wakeMin = timeToMinutes(alarmFor(profile, day) ?? "07:30");
  if (first) wakeMin = Math.min(wakeMin, timeToMinutes(first.startTime) - 45);
  wakeMin = Math.max(5 * 60, wakeMin);
  const bedMin = (wakeMin - target + 24 * 60) % (24 * 60);
  const hm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  return { day, firstEvent: first ? { title: first.title, time: first.startTime } : null, wake: hm(wakeMin), bed: hm(bedMin) };
}

export function stats(allLogs: SleepLog[], targetH = 8) {
  const logs = allLogs.filter((l) => !isNap(l));
  const last7 = logs.filter((l) => l.date >= addDays(toDayString(), -7));
  const durations = last7.map(durationMin);
  const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  const debt = durations.reduce((a, d) => a + Math.max(0, targetH * 60 - d), 0);
  const avgClock = (list: string[]) => {
    if (!list.length) return null;
    // moyenne circulaire simple autour de minuit
    const mins = list.map((s) => {
      const m = timeToMinutes(s.slice(11, 16));
      return m < 12 * 60 ? m + 24 * 60 : m;
    });
    const a = Math.round(mins.reduce((x, y) => x + y, 0) / mins.length) % (24 * 60);
    return `${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
  };
  const avgWake = last7.length
    ? (() => {
        const m = Math.round(last7.map((l) => timeToMinutes(l.wakeAt.slice(11, 16))).reduce((a, b) => a + b, 0) / last7.length);
        return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      })()
    : null;
  return { nights: last7.length, avg, debt, avgBed: avgClock(last7.map((l) => l.bedAt)), avgWake };
}

// ---------- Siestes ----------

export const NAP_OPTIONS = [
  { min: 20, label: "Flash 20 min", hint: "récupère sans être dans le gaz" },
  { min: 30, label: "30 min", hint: "bon compromis" },
  { min: 90, label: "Cycle 90 min", hint: "si grosse fatigue" },
] as const;

export function startNap(targetMin: number) {
  ls.set(K_NAP, JSON.stringify({ at: toLocal(new Date()), target: targetMin }));
  notify();
}

export function napStarted(): { at: string; target: number } | null {
  try {
    return JSON.parse(ls.get(K_NAP) ?? "null");
  } catch {
    return null;
  }
}

export async function endNap() {
  const n = napStarted();
  ls.set(K_NAP, null);
  if (!n) return null;
  // On ne compte pas plus de 30 min au-delà de la durée prévue (app oubliée en arrière-plan).
  const end = Math.min(Date.now(), fromLocal(n.at).getTime() + (n.target + 30) * 60_000);
  const id = await saveSleep({ bedAt: n.at, wakeAt: toLocal(new Date(end)), quality: null, source: "bouton", note: null, kind: "sieste" });
  notify();
  return id;
}

export function cancelNap() {
  ls.set(K_NAP, null);
  notify();
}

/** Créneau de sieste libre aujourd'hui entre 12:30 et 16:30 (au moins 30 min), d'après le planning. */
export async function napSlotToday(): Promise<{ start: string; end: string } | null> {
  const day = toDayString();
  const events = (await getEventsForDay(day)).filter((e) => e.type !== "repas" || /déjeuner/i.test(e.title));
  const busy = events.map((e) => [timeToMinutes(e.startTime), timeToMinutes(e.endTime)] as const);
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let s = Math.max(12 * 60 + 30, Math.ceil(nowMin / 15) * 15); s + 30 <= 16 * 60 + 30; s += 15) {
    const e = s + 30;
    if (busy.every(([bs, be]) => e <= bs || s >= be)) {
      const hm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      return { start: hm(s), end: hm(e) };
    }
  }
  return null;
}

export function napsOf(logs: SleepLog[], day: string) {
  return logs.filter((l) => isNap(l) && l.date === day);
}
