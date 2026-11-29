import type { Profile } from "@prisma/client";

export const ACTIVITY_LEVELS = {
  sedentaire: { label: "Sédentaire (bureau, peu de pas)", factor: 1.2 },
  leger: { label: "Léger (1-3 séances / sem.)", factor: 1.375 },
  modere: { label: "Modéré (3-5 séances / sem.)", factor: 1.55 },
  actif: { label: "Actif (6-7 séances / sem.)", factor: 1.725 },
  tres_actif: { label: "Très actif (2 séances / jour, métier physique)", factor: 1.9 },
} as const;

export type ActivityKey = keyof typeof ACTIVITY_LEVELS;

export const MEAL_TYPES = {
  petit_dej: "Petit-déjeuner",
  dejeuner: "Déjeuner",
  collation: "Collation",
  diner: "Dîner",
} as const;

export type MealType = keyof typeof MEAL_TYPES;

export function guessMealType(date = new Date()): MealType {
  const h = date.getHours();
  if (h < 10) return "petit_dej";
  if (h < 15) return "dejeuner";
  if (h < 18) return "collation";
  return "diner";
}

export interface Targets {
  bmr: number;
  tdee: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

/** Mifflin-St Jeor + facteur d'activité, puis surplus PDM. Protéines et lipides en g/kg, le reste en glucides. */
export function computeTargets(p: Pick<Profile, "sex" | "age" | "heightCm" | "weightKg" | "activity" | "surplus" | "proteinPerKg" | "fatPerKg">, extraKcal = 0): Targets {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "F" ? -161 : 5);
  const factor = ACTIVITY_LEVELS[p.activity as ActivityKey]?.factor ?? 1.55;
  const tdee = bmr * factor;
  const kcal = tdee + p.surplus + extraKcal;
  const protein = p.proteinPerKg * p.weightKg;
  const fat = p.fatPerKg * p.weightKg;
  const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4);
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    kcal: Math.round(kcal),
    protein: Math.round(protein),
    fat: Math.round(fat),
    carbs: Math.round(carbs),
  };
}

export interface Totals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function sumTotals(rows: Totals[]): Totals {
  return rows.reduce(
    (acc, r) => ({ kcal: acc.kcal + r.kcal, protein: acc.protein + r.protein, carbs: acc.carbs + r.carbs, fat: acc.fat + r.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export function remaining(t: Targets, eaten: Totals): Totals {
  return {
    kcal: t.kcal - eaten.kcal,
    protein: t.protein - eaten.protein,
    carbs: t.carbs - eaten.carbs,
    fat: t.fat - eaten.fat,
  };
}
