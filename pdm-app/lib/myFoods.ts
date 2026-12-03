"use client";

import { add, all, notify, remove, update } from "./idb";
import type { Food } from "./foods";
import type { MyFood } from "./types";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/**
 * Mémorise un aliment perso à partir d'une quantité mangée et de ses macros (totales pour `grams`).
 * Même nom (accents / majuscules ignorés) → mis à jour, compteur d'utilisations +1.
 */
export async function rememberFood(name: string, grams: number, totals: { kcal: number; protein: number; carbs: number; fat: number }) {
  const n = name.trim();
  if (!n || grams <= 0 || totals.kcal <= 0) return;
  const r = 100 / grams;
  const per100 = { kcal: round1(totals.kcal * r), protein: round1(totals.protein * r), carbs: round1(totals.carbs * r), fat: round1(totals.fat * r) };
  const existing = (await all("myFoods")).find((f) => norm(f.name) === norm(n));
  if (existing) await update("myFoods", existing.id, { ...per100, name: n, portionG: Math.round(grams), uses: existing.uses + 1, lastUsed: Date.now() });
  else await add("myFoods", { name: n, ...per100, portionG: Math.round(grams), uses: 1, lastUsed: Date.now() });
  notify();
}

/** Une utilisation de plus (garde la portion choisie comme nouvelle portion habituelle). */
export async function bumpMyFood(id: number, grams: number) {
  const f = (await all("myFoods")).find((x) => x.id === id);
  if (f) await update("myFoods", id, { uses: f.uses + 1, lastUsed: Date.now(), portionG: Math.round(grams) });
  notify();
}

export async function forgetFood(id: number) {
  await remove("myFoods", id);
  notify();
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Aliment perso au format de la base (clé `my:<id>`, 1 « pièce » = la portion habituelle). */
export function asFood(f: MyFood): Food {
  return { key: `my:${f.id}`, name: f.name, category: "plats", kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, unit: "g", gramsPerUnit: f.portionG, pricePerKg: 0 };
}

export async function myFoodsAsFoods(): Promise<Food[]> {
  return (await all("myFoods")).sort((a, b) => b.uses - a.uses || b.lastUsed - a.lastUsed).map(asFood);
}
