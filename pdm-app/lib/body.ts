"use client";

import { add, all, get, notify, remove, update } from "./idb";
import { addDays, daysBetween, toDayString } from "./dates";
import type { ProgressPhoto, WeightLog } from "./types";

/** Nombre signé à la française : +0,45 */
export const fr = (n: number, d = 1, sign = true) => `${sign && n >= 0 ? "+" : ""}${n.toFixed(d).replace(".", ",")}`;

/** Note la pesée et / ou le tour de taille du jour (une ligne par jour). */
export async function logBody(weightKg: number | null, waistCm: number | null) {
  const date = toDayString();
  const existing = (await all("weightLogs")).find((l) => l.date === date);
  const patch: Partial<WeightLog> = {};
  if (weightKg && weightKg > 0) patch.weightKg = weightKg;
  if (waistCm && waistCm > 0) patch.waistCm = waistCm;
  if (!Object.keys(patch).length) return;
  if (existing) await update("weightLogs", existing.id, patch);
  else {
    const last = (await all("weightLogs")).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    await add("weightLogs", { date, weightKg: patch.weightKg ?? last?.weightKg ?? (await get("profile", 1))?.weightKg ?? 0, waistCm: patch.waistCm ?? null });
  }
  if (patch.weightKg) await update("profile", 1, { weightKg: patch.weightKg });
  notify();
}

/** Pente (kg / jour) par régression linéaire, plus robuste qu'un écart premier / dernier. */
function slope(points: { x: number; y: number }[]) {
  if (points.length < 2) return null;
  const mx = points.reduce((a, p) => a + p.x, 0) / points.length;
  const my = points.reduce((a, p) => a + p.y, 0) / points.length;
  const num = points.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0);
  const den = points.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return den ? num / den : null;
}

export interface BodyTrend {
  weightPerMonth: number | null; // kg / mois sur ~4 semaines
  waistChange: number | null; // cm sur ~4 semaines
  lastWaist: WeightLog | null;
  daysSinceCheck: number | null; // jours depuis le dernier tour de taille
  verdict: { tone: "ok" | "warn" | "info"; title: string; text: string; delta: number };
}

export function bodyTrend(logs: WeightLog[], today = toDayString()): BodyTrend {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const from = addDays(today, -28);
  const recent = sorted.filter((l) => l.date >= from && l.weightKg > 0);
  const firstDay = recent[0]?.date;
  const s = recent.length >= 3 && firstDay && daysBetween(firstDay, recent.at(-1)!.date) >= 10 ? slope(recent.map((l) => ({ x: daysBetween(firstDay, l.date), y: l.weightKg }))) : null;
  const weightPerMonth = s === null ? null : s * 30;

  const waists = sorted.filter((l) => l.waistCm);
  const lastWaist = waists.at(-1) ?? null;
  const ref = lastWaist ? [...waists].reverse().find((l) => daysBetween(l.date, lastWaist.date) >= 21) : null;
  const waistChange = lastWaist && ref ? ((lastWaist.waistCm! - ref.waistCm!) / daysBetween(ref.date, lastWaist.date)) * 28 : null;
  const daysSinceCheck = lastWaist ? daysBetween(lastWaist.date, today) : null;

  let verdict: BodyTrend["verdict"];
  if (weightPerMonth === null) {
    verdict = { tone: "info", title: "Pas encore assez de pesées", text: "Pèse-toi 3-4 fois par semaine, le matin à jeun, et mesure ton tour de taille une fois par semaine : au bout de 2 semaines, je te dis si tu prends du muscle ou du gras.", delta: 0 };
  } else if (waistChange !== null && waistChange >= 1 && weightPerMonth < 1.2) {
    verdict = { tone: "warn", title: "Le tour de taille monte", text: `${fr(waistChange)} cm sur 4 semaines : ça part un peu dans les poignées d'amour. Je te conseille de retirer 150 kcal par jour.`, delta: -150 };
  } else if (weightPerMonth > 0.8) {
    verdict = { tone: "warn", title: "Prise un peu rapide", text: `${fr(weightPerMonth, 2)} kg/mois : au-delà de ~0,8 kg/mois, une bonne part est du gras. Retire 100 kcal par jour.`, delta: -100 };
  } else if (weightPerMonth < 0.15) {
    verdict = { tone: "warn", title: "Prise trop lente", text: `${fr(weightPerMonth, 2)} kg/mois : pour construire du muscle, il faut un petit surplus. Ajoute 100 kcal par jour.`, delta: 100 };
  } else {
    verdict = {
      tone: "ok",
      title: "Prise de masse propre 👌",
      text: `${fr(weightPerMonth, 2)} kg/mois${waistChange !== null ? ` et tour de taille ${fr(waistChange)} cm` : ""} : c'est surtout du muscle. Ne change rien.`,
      delta: 0,
    };
  }
  return { weightPerMonth, waistChange, lastWaist, daysSinceCheck, verdict };
}

const ADJ_KEY = "pdm-surplus-adjusted";
/** Ajuste le surplus du profil (bornes 0-600 kcal) ; mémorise la date pour ne pas reproposer avant 14 jours. */
export async function applySurplusDelta(delta: number) {
  const p = await get("profile", 1);
  if (!p) return;
  const surplus = Math.max(0, Math.min(600, (p.surplus ?? 300) + delta));
  await update("profile", 1, { surplus });
  try {
    localStorage.setItem(ADJ_KEY, toDayString());
  } catch {
    /* rien */
  }
  notify();
  return surplus;
}
export function recentlyAdjusted() {
  try {
    const d = localStorage.getItem(ADJ_KEY);
    return !!d && daysBetween(d, toDayString()) < 14;
  } catch {
    return false;
  }
}

/** Réduit une photo (900 px max, JPEG) pour ne pas remplir le téléphone. */
export async function compressPhoto(file: File, max = 900): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * r);
    c.height = Math.round(img.naturalHeight * r);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.75);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function addPhoto(pose: ProgressPhoto["pose"], dataUrl: string) {
  const p = await get("profile", 1);
  await add("photos", { date: toDayString(), pose, dataUrl, weightKg: p?.weightKg ?? null });
  notify();
}
export async function deletePhoto(id: number) {
  await remove("photos", id);
  notify();
}
