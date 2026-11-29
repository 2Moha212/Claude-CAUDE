"use client";

import { add, all, get, notify, remove, update } from "../idb";
import { FOOD_BY_KEY, matchFood } from "../foods";
import { toDayString } from "../dates";
import type { Todo } from "../types";

// ---------- Rappels / choses à faire ----------

async function syncEvent(t: Todo) {
  // Un rappel daté avec heure apparaît aussi dans le planning (créneau « Rendez-vous » d'1 h).
  if (t.eventId) await remove("events", t.eventId);
  let eventId: number | null = null;
  if (t.date && t.time && !t.done) {
    const [h, m] = t.time.split(":").map(Number);
    const end = Math.min(23 * 60 + 59, h * 60 + m + 60);
    eventId = await add("events", {
      title: t.title,
      type: "rdv",
      dayOfWeek: null,
      date: t.date,
      startTime: t.time,
      endTime: `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`,
      location: null,
      notes: t.notes,
      templateId: null,
      source: `todo-${t.id}`,
    });
  }
  await update("todos", t.id, { eventId });
}

export async function addTodo(input: { title: string; date: string | null; time: string | null; remindMin: number | null; notes?: string | null }) {
  const title = input.title.trim();
  if (!title) return null;
  const id = await add("todos", { title, date: input.date, time: input.time, remindMin: input.remindMin, notes: input.notes?.trim() || null, done: false, createdAt: Date.now(), eventId: null, notifiedAt: null });
  const t = await get("todos", id);
  if (t) await syncEvent(t);
  notify();
  return id;
}

export async function updateTodo(id: number, patch: Partial<Todo>) {
  await update("todos", id, { ...patch, notifiedAt: null });
  const t = await get("todos", id);
  if (t) await syncEvent(t);
  notify();
}

export async function toggleTodo(id: number) {
  const t = await get("todos", id);
  if (!t) return;
  await update("todos", id, { done: !t.done });
  const fresh = await get("todos", id);
  if (fresh) await syncEvent(fresh);
  notify();
}

export async function deleteTodo(id: number) {
  const t = await get("todos", id);
  if (t?.eventId) await remove("events", t.eventId);
  await remove("todos", id);
  notify();
}

export async function markNotified(id: number) {
  await update("todos", id, { notifiedAt: Date.now() });
}

// ---------- Liste de courses ----------

export async function addShopping(name: string, quantity?: string | null) {
  const n = name.trim();
  if (!n) return;
  const existing = (await all("shopping")).find((s) => !s.done && s.name.toLowerCase() === n.toLowerCase());
  if (existing) return;
  await add("shopping", { name: n, quantity: quantity?.trim() || null, foodKey: matchFood(n)?.key ?? null, done: false, createdAt: Date.now() });
  notify();
}

export async function addManyShopping(names: string[]) {
  for (const n of names) await addShopping(n);
}

export async function toggleShopping(id: number) {
  const s = await get("shopping", id);
  if (s) await update("shopping", id, { done: !s.done });
  notify();
}

export async function deleteShopping(id: number) {
  await remove("shopping", id);
  notify();
}

/** Quantité en grammes/ml/pièces depuis le texte libre (« 1 kg », « 500 g », « x6 », « 2 »). */
function parseQty(q: string | null, unit: string, gramsPerUnit?: number): number {
  const s = (q ?? "").toLowerCase().replace(",", ".");
  const m = s.match(/(\d+(?:\.\d+)?)\s*(kg|g|l|cl|ml)?/);
  if (!m) return unit === "piece" ? 6 : 500; // quantité typique d'un achat
  const v = parseFloat(m[1]);
  const u = m[2];
  if (unit === "piece") return u ? Math.max(1, Math.round((u === "kg" ? v * 1000 : v) / (gramsPerUnit ?? 100))) : v;
  if (u === "kg" || u === "l") return v * 1000;
  if (u === "cl") return v * 10;
  if (u === "g" || u === "ml") return v;
  return v * (gramsPerUnit ?? 100); // « 2 » d'un aliment au poids
}

/**
 * Fin des courses : les articles cochés passent dans le frigo, le ticket est ajouté au budget,
 * et son montant est réparti entre les articles selon leur prix moyen (pour le coût par portion).
 */
export async function finishShopping(total: number, store: string) {
  const bought = (await all("shopping")).filter((s) => s.done);
  if (bought.length === 0 && total <= 0) return 0;
  const lines = bought.map((s) => {
    const food = (s.foodKey && FOOD_BY_KEY.get(s.foodKey)) || matchFood(s.name);
    const unit = food?.unit ?? "g";
    const qty = parseQty(s.quantity, unit, food?.gramsPerUnit);
    const grams = unit === "piece" ? qty * (food?.gramsPerUnit ?? 100) : qty;
    const estimate = food ? (food.pricePerKg * grams) / 1000 : 2;
    return { s, food, unit, qty, estimate };
  });
  const sumEst = lines.reduce((a, l) => a + l.estimate, 0) || 1;
  const pantry = await all("pantry");
  for (const l of lines) {
    const price = total > 0 ? (total * l.estimate) / sumEst : l.estimate;
    const existing = pantry.find((p) => (l.food && p.foodKey === l.food.key) || p.name.toLowerCase() === l.s.name.toLowerCase());
    if (existing) {
      await update("pantry", existing.id, { quantity: existing.quantity + l.qty, quantityBought: l.qty, pricePaid: Math.round(price * 100) / 100 });
    } else {
      await add("pantry", {
        name: l.food?.name ?? l.s.name,
        foodKey: l.food?.key ?? null,
        category: l.food?.category ?? "autre",
        quantity: l.qty,
        unit: l.unit,
        gramsPerUnit: l.unit === "piece" ? l.food?.gramsPerUnit ?? 100 : null,
        quantityBought: l.qty,
        pricePaid: Math.round(price * 100) / 100,
        kcal100: l.food?.kcal ?? 0,
        protein100: l.food?.protein ?? 0,
        carbs100: l.food?.carbs ?? 0,
        fat100: l.food?.fat ?? 0,
      });
    }
    await remove("shopping", l.s.id);
  }
  if (total > 0) await add("expenses", { date: toDayString(), amount: Math.round(total * 100) / 100, store: store.trim() || "Courses", note: bought.length ? `${bought.length} articles de la liste` : null });
  notify();
  return bought.length;
}
