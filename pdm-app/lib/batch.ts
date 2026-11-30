import { FOOD_BY_KEY } from "./foods";
import { RECIPES, type Recipe } from "./recipes";
import { gramsInStock, pricePerGram } from "./mealgen";
import { clamp } from "./format";
import type { PantryItem } from "./types";

export interface BatchDish {
  recipe: Recipe;
  portions: number;
  perPortion: { kcal: number; protein: number; carbs: number; fat: number; cost: number };
  ingredients: { key: string; name: string; grams: number }[]; // pour toutes les portions
}
export interface BatchPlan {
  dishes: BatchDish[];
  missing: { key: string; name: string; grams: number; label: string }[];
  totalCost: number;
  steps: string[];
}

/**
 * Batch cooking : 3 plats déjeuner / dîner (protéines principales différentes), chacun en `portions` boîtes,
 * dimensionnés à ~30 % de l'objectif du jour. Priorité : ce qu'il y a déjà au frigo, puis protéines par euro.
 */
export function planBatch(pantry: PantryItem[], kcalTarget: number, portions = 4, skip: string[] = []): BatchPlan {
  const perMeal = clamp(kcalTarget * 0.3, 500, 950);
  const stock = new Map<string, PantryItem>();
  for (const p of pantry) if (p.foodKey && p.quantity > 0) stock.set(p.foodKey, p);
  const price = (key: string) => {
    const p = stock.get(key);
    const ppg = p ? pricePerGram(p) : 0;
    return ppg > 0 ? ppg : (FOOD_BY_KEY.get(key)?.pricePerKg ?? 8) / 1000;
  };

  // Plats qui se gardent et se réchauffent bien (pas d'omelette, de toasts ni de wraps à monter au dernier moment).
  const scored = RECIPES.filter((r) => (r.meal.includes("dejeuner") || r.meal.includes("diner")) && !skip.includes(r.id) && !/omelette|toast|wrap|assiette/i.test(r.name))
    .map((r) => {
      const ings = r.ingredients.filter((i) => !i.optional || stock.has(i.key));
      const base = ings.reduce(
        (a, i) => {
          const f = FOOD_BY_KEY.get(i.key);
          if (!f) return a;
          a.kcal += (f.kcal * i.grams) / 100;
          a.protein += (f.protein * i.grams) / 100;
          a.carbs += (f.carbs * i.grams) / 100;
          a.fat += (f.fat * i.grams) / 100;
          a.cost += price(i.key) * i.grams;
          return a;
        },
        { kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 },
      );
      const scale = clamp(perMeal / Math.max(1, base.kcal), 0.6, 1.8);
      const coverage = ings.filter((i) => stock.has(i.key)).length / Math.max(1, ings.length);
      const per = { kcal: base.kcal * scale, protein: base.protein * scale, carbs: base.carbs * scale, fat: base.fat * scale, cost: base.cost * scale };
      const score = coverage * 3 + (per.protein / Math.max(1, per.kcal)) * 40 - per.cost * 0.3 + (r.minutes <= 30 ? 0.3 : 0);
      return { r, ings, scale, per, score, main: ings[0]?.key ?? r.id };
    })
    .sort((a, b) => b.score - a.score);

  const picked: typeof scored = [];
  for (const s of scored) {
    if (picked.length >= 3) break;
    if (picked.some((p) => p.main === s.main)) continue; // varier la protéine principale
    picked.push(s);
  }

  const dishes: BatchDish[] = picked.map((p) => ({
    recipe: p.r,
    portions,
    perPortion: { kcal: Math.round(p.per.kcal), protein: Math.round(p.per.protein), carbs: Math.round(p.per.carbs), fat: Math.round(p.per.fat), cost: Math.round(p.per.cost * 100) / 100 },
    ingredients: p.ings.map((i) => ({ key: i.key, name: FOOD_BY_KEY.get(i.key)?.name ?? i.key, grams: Math.round(i.grams * p.scale * portions) })),
  }));

  const need = new Map<string, number>();
  for (const d of dishes) for (const i of d.ingredients) need.set(i.key, (need.get(i.key) ?? 0) + i.grams);
  const missing = [...need]
    .map(([key, grams]) => {
      const have = stock.has(key) ? gramsInStock(stock.get(key)!) : 0;
      const f = FOOD_BY_KEY.get(key);
      const g = Math.ceil((grams - have) / 50) * 50;
      const pieces = f?.unit === "piece" && f.gramsPerUnit ? Math.ceil((grams - have) / f.gramsPerUnit) : null;
      return { key, name: f?.name ?? key, grams: g, label: pieces ? `${pieces} pièce${pieces > 1 ? "s" : ""}` : g >= 1000 ? `${(g / 1000).toFixed(1).replace(".", ",")} kg` : `${g} g` };
    })
    .filter((m) => m.grams > 0);

  const steps = [
    "Lance d'abord les féculents (riz, pâtes, patates) : ils cuisent pendant que tu prépares le reste.",
    "Enfourne ou poêle toutes les protéines en même temps (plaque au four 200 °C ≈ 20-25 min pour poulet / dinde).",
    "Légumes vapeur ou au four sur une 2ᵉ plaque.",
    `Répartis en ${dishes.length * portions} boîtes : 3-4 jours au frigo, le reste au congélateur (se garde 2-3 mois).`,
  ];
  return { dishes, missing, totalCost: dishes.reduce((a, d) => a + d.perPortion.cost * d.portions, 0), steps };
}

/** Classement « rentabilité » : protéines et calories par euro (prix payé si connu, sinon prix moyen). */
export function valueRanking(pantry: PantryItem[]) {
  const own = new Map<string, number>();
  for (const p of pantry) if (p.foodKey && pricePerGram(p) > 0) own.set(p.foodKey, pricePerGram(p) * 1000);
  return [...FOOD_BY_KEY.values()]
    .filter((f) => f.pricePerKg > 0 && f.protein >= 3 && f.kcal > 0)
    .map((f) => {
      const kg = own.get(f.key) ?? f.pricePerKg;
      return { key: f.key, name: f.name, category: f.category, pricePerKg: kg, own: own.has(f.key), proteinPerEuro: (f.protein * 10) / kg, kcalPerEuro: (f.kcal * 10) / kg, protein100: f.protein, proteinShare: (f.protein * 4) / f.kcal };
    });
}
