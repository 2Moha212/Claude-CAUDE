"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { FOOD_BY_KEY, matchFood } from "@/lib/foods";
import { RECIPES } from "@/lib/recipes";
import { toDayString, nowTime } from "@/lib/dates";
import { gramsInStock } from "@/lib/mealgen";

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
  await prisma.pantryItem.create({
    data: {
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
    },
  });
  revalidatePath("/frigo");
}

export async function adjustPantry(id: number, delta: number) {
  const p = await prisma.pantryItem.findUnique({ where: { id } });
  if (!p) return;
  await prisma.pantryItem.update({ where: { id }, data: { quantity: Math.max(0, Math.round((p.quantity + delta) * 100) / 100) } });
  revalidatePath("/frigo");
}

export async function setPantryQuantity(id: number, quantity: number) {
  await prisma.pantryItem.update({ where: { id }, data: { quantity: Math.max(0, quantity) } });
  revalidatePath("/frigo");
}

/** Rachat : remet du stock et met à jour le prix de référence. */
export async function restockPantry(fd: FormData) {
  const id = Number(fd.get("id"));
  const p = await prisma.pantryItem.findUnique({ where: { id } });
  if (!p) return;
  const qty = n(fd.get("quantity"));
  const price = n(fd.get("price"));
  if (qty <= 0) return;
  await prisma.pantryItem.update({
    where: { id },
    data: { quantity: p.quantity + qty, quantityBought: qty, pricePaid: price > 0 ? price : p.pricePaid * (qty / p.quantityBought) },
  });
  revalidatePath("/frigo");
}

export async function deletePantryItem(id: number) {
  await prisma.pantryItem.delete({ where: { id } }).catch(() => null);
  revalidatePath("/frigo");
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
    const p = ing.pantryId ? await prisma.pantryItem.findUnique({ where: { id: ing.pantryId } }) : null;
    const per = p && p.kcal100 > 0 ? { kcal: p.kcal100, protein: p.protein100, carbs: p.carbs100, fat: p.fat100 } : food;
    const r = ing.grams / 100;
    await prisma.foodEntry.create({
      data: {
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
      },
    });
    if (p) {
      const usedUnits = p.unit === "piece" ? ing.grams / (p.gramsPerUnit ?? 100) : ing.grams;
      const left = Math.max(0, Math.round((p.quantity - usedUnits) * 100) / 100);
      await prisma.pantryItem.update({ where: { id: p.id }, data: { quantity: gramsInStock({ ...p, quantity: left }) > 0 ? left : 0 } });
    }
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addExpense(fd: FormData) {
  const amount = n(fd.get("amount"));
  if (amount <= 0) return;
  await prisma.expense.create({
    data: {
      amount,
      store: String(fd.get("store") || "Courses").trim() || "Courses",
      date: String(fd.get("date") || toDayString()),
      note: String(fd.get("note") || "").trim() || null,
    },
  });
  revalidatePath("/", "layout");
}

export async function deleteExpense(id: number) {
  await prisma.expense.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
}

export async function updateBudget(fd: FormData) {
  await prisma.profile.update({
    where: { id: 1 },
    data: { budgetAmount: Math.max(0, n(fd.get("budgetAmount"), 60)), budgetPeriod: fd.get("budgetPeriod") === "month" ? "month" : "week" },
  });
  revalidatePath("/", "layout");
}
