"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { nowTime, toDayString } from "@/lib/dates";

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : fallback;
}

export async function updateProfile(fd: FormData) {
  const data = {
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
  await prisma.profile.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  // La pesée du jour alimente la courbe de prise de masse.
  await prisma.weightLog.upsert({
    where: { date: toDayString() },
    update: { weightKg: data.weightKg },
    create: { date: toDayString(), weightKg: data.weightKg },
  });
  revalidatePath("/", "layout");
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
  const items = input.items.filter((i) => i.name.trim() && i.grams > 0);
  if (items.length === 0) return { ok: false };
  await prisma.foodEntry.createMany({
    data: items.map((i) => ({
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
    })),
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteFoodEntry(id: number) {
  await prisma.foodEntry.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
}

export async function logWeight(fd: FormData) {
  const w = n(fd.get("weightKg"));
  if (w <= 0) return;
  const date = toDayString();
  await prisma.weightLog.upsert({ where: { date }, update: { weightKg: w }, create: { date, weightKg: w } });
  await prisma.profile.update({ where: { id: 1 }, data: { weightKg: w } });
  revalidatePath("/", "layout");
}
