"use client";

import { add, all, notify, remove } from "./idb";
import { toDayString } from "./dates";

export interface Pomodoro {
  subject: string;
  phase: "focus" | "pause";
  focusMin: number;
  startedAt: number;
  endsAt: number;
}
const KEY = "pdm-pomodoro";

export function getPomodoro(): Pomodoro | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}
export function setPomodoro(p: Pomodoro | null) {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {
    /* rien */
  }
  window.dispatchEvent(new Event("pdm-pomodoro"));
}
export function startFocus(subject: string, focusMin: number) {
  const now = Date.now();
  setPomodoro({ subject, phase: "focus", focusMin, startedAt: now, endsAt: now + focusMin * 60_000 });
}
export function startPause(p: Pomodoro, min: number) {
  const now = Date.now();
  setPomodoro({ ...p, phase: "pause", startedAt: now, endsAt: now + min * 60_000 });
}

export async function logStudy(subject: string, minutes: number, note: string | null) {
  if (minutes < 1) return;
  await add("study", { date: toDayString(), subject, minutes: Math.round(minutes), note: note?.trim() || null, createdAt: Date.now() });
  notify();
}
export async function deleteStudy(id: number) {
  await remove("study", id);
  notify();
}

/** Matières = examens à venir (titre), plus celles déjà révisées. */
export async function studyOverview() {
  const today = toDayString();
  const [events, logs] = await Promise.all([all("events"), all("study")]);
  const exams = events
    .filter((e) => e.type === "examen" && e.date && e.date >= today)
    .sort((a, b) => (a.date! + a.startTime).localeCompare(b.date! + b.startTime));
  const seen = new Set<string>();
  const subjects = exams
    .filter((e) => (seen.has(e.title) ? false : (seen.add(e.title), true)))
    .map((e) => {
      const l = logs.filter((x) => x.subject === e.title);
      return { title: e.title, date: e.date!, time: e.startTime, minutes: l.reduce((a, x) => a + x.minutes, 0), lastNote: l.sort((a, b) => b.createdAt - a.createdAt)[0]?.note ?? null };
    });
  const todayMin = logs.filter((l) => l.date === today).reduce((a, l) => a + l.minutes, 0);
  return { subjects, logs: logs.sort((a, b) => b.createdAt - a.createdAt), todayMin };
}
