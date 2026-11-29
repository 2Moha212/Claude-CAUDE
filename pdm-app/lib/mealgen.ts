import type { PantryItem } from "@prisma/client";
import { FOOD_BY_KEY } from "./foods";
import type { Totals } from "./nutrition";
import { RECIPES, type Recipe } from "./recipes";
import { clamp } from "./format";

export interface IdeaIngredient {
  key: string;
  name: string;
  grams: number;
  pantryId?: number;
  inStock: boolean;
  optional: boolean;
  cost: number;
  estimatedPrice: boolean;
}

export interface MealIdea {
  recipe: Recipe;
  scale: number;
  ingredients: IdeaIngredient[];
  missing: string[];
  totals: Totals;
  cost: number;
  estimatedCost: boolean;
  fitsMacros: boolean;
  score: number;
}

export function gramsInStock(p: Pick<PantryItem, "quantity" | "unit" | "gramsPerUnit">) {
  return p.unit === "piece" ? p.quantity * (p.gramsPerUnit ?? 100) : p.quantity;
}

export function pricePerGram(p: Pick<PantryItem, "pricePaid" | "quantityBought" | "unit" | "gramsPerUnit">) {
  const grams = p.unit === "piece" ? p.quantityBought * (p.gramsPerUnit ?? 100) : p.quantityBought;
  return grams > 0 ? p.pricePaid / grams : 0;
}

/**
 * Propose des repas faisables avec le stock, dimensionnés pour ce qu'il reste à manger,
 * et triés par adéquation (calories proches de la cible, densité en protéines) puis par coût.
 */
export function generateIdeas(pantry: PantryItem[], left: Totals, opts: { maxCost?: number; meal?: string; allowMissing?: number } = {}): MealIdea[] {
  const target = clamp(left.kcal, 250, 950);
  const byKey = new Map<string, PantryItem>();
  for (const p of pantry) if (p.foodKey && p.quantity > 0) byKey.set(p.foodKey, p);

  const ideas: MealIdea[] = [];
  for (const recipe of RECIPES) {
    if (opts.meal && !recipe.meal.includes(opts.meal as Recipe["meal"][number])) continue;

    // Calories de base (sans les optionnels absents) pour calculer l'échelle de portion.
    const baseKcal = recipe.ingredients.reduce((acc, ing) => {
      if (ing.optional && !byKey.has(ing.key)) return acc;
      const p = byKey.get(ing.key);
      const k100 = p && p.kcal100 > 0 ? p.kcal100 : FOOD_BY_KEY.get(ing.key)?.kcal ?? 0;
      return acc + (k100 * ing.grams) / 100;
    }, 0);
    const scale = Math.round(clamp(target / Math.max(1, baseKcal), 0.6, 1.6) * 10) / 10;

    const ingredients: IdeaIngredient[] = [];
    const missing: string[] = [];
    const totals: Totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    let cost = 0;
    let estimatedCost = false;

    for (const ing of recipe.ingredients) {
      const food = FOOD_BY_KEY.get(ing.key);
      if (!food) continue;
      const p = byKey.get(ing.key);
      const grams = Math.round(ing.grams * scale);
      const inStock = !!p && gramsInStock(p) >= grams;
      if (!inStock && ing.optional) continue;
      if (!inStock) missing.push(food.name);

      const per = p && p.kcal100 > 0 ? { kcal: p.kcal100, protein: p.protein100, carbs: p.carbs100, fat: p.fat100 } : food;
      totals.kcal += (per.kcal * grams) / 100;
      totals.protein += (per.protein * grams) / 100;
      totals.carbs += (per.carbs * grams) / 100;
      totals.fat += (per.fat * grams) / 100;

      const ppg = p ? pricePerGram(p) : 0;
      const estimated = !p || ppg === 0;
      const c = grams * (estimated ? food.pricePerKg / 1000 : ppg);
      if (estimated) estimatedCost = true;
      cost += c;
      ingredients.push({ key: ing.key, name: food.name, grams, pantryId: p?.id, inStock, optional: !!ing.optional, cost: c, estimatedPrice: estimated });
    }

    if (missing.length > (opts.allowMissing ?? 0)) continue;
    if (opts.maxCost !== undefined && cost > opts.maxCost) continue;

    const fitsMacros = totals.kcal <= Math.max(left.kcal, 0) + 100 && totals.fat <= Math.max(left.fat, 0) + 10;
    const closeness = 1 - Math.min(1, Math.abs(totals.kcal - target) / target);
    const proteinDensity = (totals.protein * 4) / Math.max(1, totals.kcal); // part des kcal venant des protéines
    const proteinNeed = left.protein > 0 ? clamp(left.protein / 60, 0.5, 2) : 0.5;
    const score = closeness * 2 + proteinDensity * 3 * proteinNeed - missing.length * 1.5 - cost * 0.05 + (fitsMacros ? 0.5 : 0);

    ideas.push({ recipe, scale, ingredients, missing, totals, cost, estimatedCost, fitsMacros, score });
  }
  return ideas.sort((a, b) => b.score - a.score);
}
