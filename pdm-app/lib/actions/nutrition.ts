"use client";

import { add, all, notify, put, remove, update } from "../idb";
import { nowTime, toDayString } from "../dates";
import { getProfile } from "../data";

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : fallback;
}

async function upsertWeight(weightKg: number) {
  const date = toDayString();
  const existing = (await all("weightLogs")).find((l) => l.date === date);
  if (existing) await update("weightLogs", existing.id, { weightKg });
  else await add("weightLogs", { date, weightKg });
}

export async function updateProfile(fd: FormData) {
  const cur = await getProfile();
  const data = {
    ...cur,
    name: String(fd.get("name") || "Moi"),
    sex: fd.get("sex") === "F" ? "F" : "H",
    age: Math.round(n(fd.get("age"), 22)),
    heightCm: n(fd.get("heightCm"), 178),
    weightKg: n(fd.get("weightKg"), 72),
    activity: String(fd.get("activity") || "modere"),
    surplus: Math.round(Math.min(500, Math.max(0, n(fd.get("surplus"), 400)))),
    proteinPerKg: n(fd.get("proteinPerKg"), 2),
    fatPerKg: n(fd.get("fatPerKg"), 1),
    addExerciseCalories: fd.get("addExerciseCalories") === "on",
  };
  await put("profile", { ...data, id: 1 });
  // La pesée du jour alimente la courbe de prise de masse.
  await upsertWeight(data.weightKg);
  notify();
}

export interface NewFoodItem {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export async function addFoodEntries(input: { date?: string; mealType: string; source: string; items: NewFoodItem[] }) {
  const date = input.date || toDayString();
  const time = nowTime();
  let items = input.items.filter((i) => i.name.trim() && i.grams > 0);
  // L'eau va dans le suivi de l'eau plutôt que dans le journal alimentaire.
  const water = items.filter((i) => /^eau\b/i.test(i.name.trim()) && i.kcal < 5);
  if (water.length) {
    const { addWater } = await import("../water");
    for (const w of water) await addWater(w.grams, date);
    items = items.filter((i) => !water.includes(i));
    if (items.length === 0) return { ok: true };
  }
  if (items.length === 0) return { ok: false };
  for (const i of items) {
    await add("foodEntries", {
      date,
      time,
      mealType: input.mealType,
      source: input.source,
      name: i.name.trim(),
      grams: Math.round(i.grams),
      kcal: Math.round(i.kcal),
      protein: Math.round(i.protein * 10) / 10,
      carbs: Math.round(i.carbs * 10) / 10,
      fat: Math.round(i.fat * 10) / 10,
    });
  }
  notify();
  return { ok: true };
}

export async function deleteFoodEntry(id: number) {
  await remove("foodEntries", id);
  notify();
}

export async function logWeight(fd: FormData) {
  const w = n(fd.get("weightKg"));
  if (w <= 0) return;
  await upsertWeight(w);
  await update("profile", 1, { weightKg: w });
  notify();
}
