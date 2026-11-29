"use client";

import { add, get, notify, remove, update } from "../idb";
import { FOOD_BY_KEY, matchFood } from "../foods";
import { RECIPES } from "../recipes";
import { toDayString, nowTime } from "../dates";

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : fallback;
}

export async function addPantryItem(fd: FormData) {
  const name = String(fd.get("name") || "").trim();
  if (!name) return;
  const food = (fd.get("foodKey") && FOOD_BY_KEY.get(String(fd.get("foodKey")))) || matchFood(name);
  const quantity = n(fd.get("quantity"), 0);
  const rawUnit = String(fd.get("unit") || "auto");
  const unit = rawUnit === "auto" ? food?.unit ?? "g" : rawUnit;
  await add("pantry", {
      name,
      foodKey: food?.key ?? null,
      category: food?.category ?? "autre",
      quantity,
      quantityBought: quantity,
      unit,
      gramsPerUnit: unit === "piece" ? food?.gramsPerUnit ?? 100 : null,
      pricePaid: n(fd.get("price"), 0),
      kcal100: food?.kcal ?? 0,
      protein100: food?.protein ?? 0,
      carbs100: food?.carbs ?? 0,
      fat100: food?.fat ?? 0,
  });
  notify();
}

export async function adjustPantry(id: number, delta: number) {
  const p = await get("pantry", id);
  if (!p) return;
  await update("pantry", id, { quantity: Math.max(0, Math.round((p.quantity + delta) * 100) / 100) });
  notify();
}

export async function setPantryQuantity(id: number, quantity: number) {
  await update("pantry", id, { quantity: Math.max(0, quantity) });
  notify();
}

/** Rachat : remet du stock et met à jour le prix de référence. */
export async function restockPantry(fd: FormData) {
  const id = Number(fd.get("id"));
  const p = await get("pantry", id);
  if (!p) return;
  const qty = n(fd.get("quantity"));
  const price = n(fd.get("price"));
  if (qty <= 0) return;
  await update("pantry", id, { quantity: p.quantity + qty, quantityBought: qty, pricePaid: price > 0 ? price : p.pricePaid * (qty / p.quantityBought) });
  notify();
}

export async function deletePantryItem(id: number) {
  await remove("pantry", id);
  notify();
}

/** « J'ai mangé ça » : ajoute le repas au journal et déduit les ingrédients du stock. */
export async function cookIdea(input: { recipeId: string; mealType: string; ingredients: { key: string; grams: number; pantryId?: number }[] }) {
  const recipe = RECIPES.find((r) => r.id === input.recipeId);
  if (!recipe) return { ok: false };
  const date = toDayString();
  const time = nowTime();
  for (const ing of input.ingredients) {
    const food = FOOD_BY_KEY.get(ing.key);
    if (!food) continue;
    const p = ing.pantryId ? await get("pantry", ing.pantryId) : undefined;
    const per = p && p.kcal100 > 0 ? { kcal: p.kcal100, protein: p.protein100, carbs: p.carbs100, fat: p.fat100 } : food;
    const r = ing.grams / 100;
    await add("foodEntries", {
        date,
        time,
        mealType: input.mealType,
        source: "recette",
        name: `${food.name} · ${recipe.name}`,
        grams: ing.grams,
        kcal: Math.round(per.kcal * r),
        protein: Math.round(per.protein * r * 10) / 10,
        carbs: Math.round(per.carbs * r * 10) / 10,
        fat: Math.round(per.fat * r * 10) / 10,
    });
    if (p) {
      const usedUnits = p.unit === "piece" ? ing.grams / (p.gramsPerUnit ?? 100) : ing.grams;
      const left = Math.max(0, Math.round((p.quantity - usedUnits) * 100) / 100);
      await update("pantry", p.id, { quantity: left });
    }
  }
  notify();
  return { ok: true };
}

export async function addExpense(fd: FormData) {
  const amount = n(fd.get("amount"));
  if (amount <= 0) return;
  await add("expenses", {
      amount,
      store: String(fd.get("store") || "Courses").trim() || "Courses",
      date: String(fd.get("date") || toDayString()),
      note: String(fd.get("note") || "").trim() || null,
  });
  notify();
}

export async function deleteExpense(id: number) {
  await remove("expenses", id);
  notify();
}

export async function updateBudget(fd: FormData) {
  await update("profile", 1, { budgetAmount: Math.max(0, n(fd.get("budgetAmount"), 60)), budgetPeriod: fd.get("budgetPeriod") === "month" ? "month" : "week" });
  notify();
}

/** Produit identifié (étiquette / marque) : ajout au frigo et, si un prix est donné, au budget. */
export async function addScannedProduct(p: {
  name: string;
  generic: string;
  category: string;
  quantity: number;
  unit: string;
  gramsPerUnit: number | null;
  kcal100: number;
  protein100: number;
  carbs100: number;
  fat100: number;
  price: number;
  store: string;
  addExpense: boolean;
}) {
  const food = matchFood(p.generic) ?? matchFood(p.name);
  await add("pantry", {
    name: p.name.trim() || p.generic,
    foodKey: food?.key ?? null,
    category: p.category || food?.category || "autre",
    quantity: p.quantity,
    unit: p.unit,
    gramsPerUnit: p.unit === "piece" ? p.gramsPerUnit || food?.gramsPerUnit || 100 : null,
    quantityBought: p.quantity,
    pricePaid: Math.max(0, p.price),
    kcal100: p.kcal100,
    protein100: p.protein100,
    carbs100: p.carbs100,
    fat100: p.fat100,
  });
  if (p.addExpense && p.price > 0) {
    await add("expenses", { date: toDayString(), amount: Math.round(p.price * 100) / 100, store: p.store.trim() || "Courses", note: p.name.trim() || p.generic });
  }
  notify();
  return food?.key ?? null;
}
