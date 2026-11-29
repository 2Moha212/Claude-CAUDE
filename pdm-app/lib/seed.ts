"use client";

import { add, addMany, all, clearAll, notify } from "./idb";
import { FOOD_BY_KEY } from "./foods";
import { addDays, isoDayOfWeek, startOfWeek, toDayString } from "./dates";
import { e1rm, estimateKcal } from "./sport";
import type { NewRow } from "./types";

let readyPromise: Promise<void> | null = null;

/** Ouvre la base et charge les données de démo au tout premier lancement. */
export function ensureReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      const profiles = await all("profile");
      if (profiles.length === 0) await seedDemo();
      // Demande au navigateur de ne pas effacer les données en cas de manque d'espace.
      navigator.storage?.persist?.().catch(() => null);
    })();
  }
  return readyPromise;
}

export async function resetDemo() {
  await clearAll();
  await seedDemo();
  notify();
}

export async function seedDemo() {
  const today = toDayString();

  // ---------- Profil PDM ----------
  await addMany("profile", [
    {
      id: 1,
      name: "Moi",
      sex: "H",
      age: 22,
      heightCm: 180,
      weightKg: 74.5,
      activity: "modere",
      surplus: 350,
      proteinPerKg: 2,
      fatPerKg: 1,
      addExerciseCalories: false,
      budgetAmount: 65,
      budgetPeriod: "week",
    },
  ]);
  const noise = [0, 0.1, -0.05, 0, 0.15, -0.2, 0.1, -0.1, 0.2];
  await addMany(
    "weightLogs",
    Array.from({ length: 9 }, (_, i) => 8 - i).map((w) => ({ date: addDays(today, -w * 7), weightKg: Math.round((74.5 - w * 0.09 + noise[w]) * 10) / 10 })),
  );

  // ---------- Frigo / placards ----------
  const pantry: [string, number, number, number][] = [
    // foodKey, quantité restante, quantité achetée, prix payé
    ["poulet", 600, 1000, 10.9],
    ["oeufs", 9, 12, 3.6],
    ["riz", 1400, 2000, 4.2],
    ["pates", 700, 1000, 1.6],
    ["flocons_avoine", 800, 1000, 1.9],
    ["lait", 1500, 2000, 2.1],
    ["banane", 5, 6, 1.9],
    ["skyr", 450, 900, 3.9],
    ["brocolis", 450, 1000, 2.6],
    ["boeuf_hache5", 250, 500, 6.5],
    ["sauce_tomate", 400, 500, 1.4],
    ["huile_olive", 600, 1000, 9.5],
    ["beurre_cacahuete", 300, 350, 3.2],
    ["thon", 280, 420, 5.4],
    ["pommes_de_terre", 1800, 2500, 3.5],
    ["emmental", 150, 200, 2.3],
    ["fruits_rouges", 500, 750, 4.9],
    ["whey", 1400, 2000, 45],
  ];
  await addMany(
    "pantry",
    pantry.map(([key, quantity, quantityBought, pricePaid]) => {
      const f = FOOD_BY_KEY.get(key)!;
      return {
        name: f.name,
        foodKey: key,
        category: f.category,
        quantity,
        unit: f.unit,
        gramsPerUnit: f.gramsPerUnit ?? null,
        quantityBought,
        pricePaid,
        kcal100: f.kcal,
        protein100: f.protein,
        carbs100: f.carbs,
        fat100: f.fat,
      };
    }),
  );

  // ---------- Dépenses de courses ----------
  const monday = startOfWeek(today);
  const expenses: [number, number, string, string | null][] = [
    [-7, 38.4, "Lidl", "Grosses courses"],
    [-4, 12.9, "Carrefour City", null],
    [0, 31.7, "Lidl", "Viande + féculents"],
    [Math.min(2, Math.max(0, isoDayOfWeek(today) - 1)), 9.3, "Boulangerie / marché", "Fruits"],
  ];
  await addMany(
    "expenses",
    expenses.map(([off, amount, store, note]) => ({ date: addDays(monday, off), amount, store, note })).filter((e) => e.date <= today),
  );

  // ---------- Exercices & séances types ----------
  const exercises: [string, string][] = [
    ["Développé couché", "Pectoraux"],
    ["Développé incliné haltères", "Pectoraux"],
    ["Développé militaire", "Épaules"],
    ["Élévations latérales", "Épaules"],
    ["Dips", "Triceps"],
    ["Extension triceps poulie", "Triceps"],
    ["Tractions", "Dos"],
    ["Rowing barre", "Dos"],
    ["Tirage vertical", "Dos"],
    ["Rowing haltère", "Dos"],
    ["Curl barre EZ", "Biceps"],
    ["Curl marteau", "Biceps"],
    ["Squat", "Jambes"],
    ["Soulevé de terre roumain", "Jambes"],
    ["Presse à cuisses", "Jambes"],
  ];
  const ex = new Map<string, number>();
  for (const [name, muscleGroup] of exercises) ex.set(name, await add("exercises", { name, muscleGroup }));

  // [exercice, séries, reps min, reps max, charge de départ il y a 3 semaines]
  type Plan = [string, number, number, number, number][];
  const pushPlan: Plan = [
    ["Développé couché", 4, 6, 8, 70],
    ["Développé incliné haltères", 3, 8, 10, 24],
    ["Développé militaire", 3, 6, 8, 40],
    ["Élévations latérales", 3, 12, 15, 10],
    ["Extension triceps poulie", 3, 10, 12, 25],
  ];
  const pullPlan: Plan = [
    ["Tractions", 4, 6, 8, 0],
    ["Rowing barre", 4, 8, 10, 60],
    ["Tirage vertical", 3, 10, 12, 55],
    ["Curl barre EZ", 3, 8, 10, 30],
    ["Curl marteau", 3, 10, 12, 14],
  ];
  const push = await add("templates", { name: "Push — Pecs / Épaules / Triceps" });
  const pull = await add("templates", { name: "Pull — Dos / Biceps" });
  for (const [tpl, plan] of [
    [push, pushPlan],
    [pull, pullPlan],
  ] as const) {
    await addMany(
      "templateExercises",
      plan.map(([name, sets, rmin, rmax], order) => ({
        templateId: tpl,
        exerciseId: ex.get(name)!,
        order,
        targetSets: sets,
        targetRepsMin: rmin,
        targetRepsMax: rmax,
      })),
    );
  }

  // ---------- Emploi du temps (récurrent chaque semaine) ----------
  type Ev = { title: string; type: string; dayOfWeek: number; startTime: string; endTime: string; location?: string; templateId?: number; notes?: string };
  const events: Ev[] = [
    { title: "Comptabilité générale", type: "cours", dayOfWeek: 1, startTime: "08:30", endTime: "10:30", location: "Amphi B" },
    { title: "Droit des contrats", type: "cours", dayOfWeek: 1, startTime: "10:45", endTime: "12:45", location: "Salle 204" },
    { title: "Audit", type: "cours", dayOfWeek: 1, startTime: "14:00", endTime: "16:00", location: "Salle 112" },
    { title: "Fiscalité", type: "cours", dayOfWeek: 2, startTime: "09:00", endTime: "12:00", location: "Amphi A" },
    { title: "Contrôle de gestion", type: "cours", dayOfWeek: 2, startTime: "13:30", endTime: "15:30", location: "Salle 301" },
    { title: "Comptabilité approfondie", type: "cours", dayOfWeek: 3, startTime: "08:30", endTime: "11:30", location: "Salle 204" },
    { title: "Anglais des affaires", type: "cours", dayOfWeek: 3, startTime: "13:00", endTime: "14:30", location: "Salle 015" },
    { title: "Audit — TD", type: "cours", dayOfWeek: 4, startTime: "08:30", endTime: "10:30", location: "Salle 112" },
    { title: "Droit des sociétés", type: "cours", dayOfWeek: 4, startTime: "10:45", endTime: "12:45", location: "Amphi B" },
    { title: "Consolidation", type: "cours", dayOfWeek: 4, startTime: "14:00", endTime: "17:00", location: "Salle 301" },
    { title: "Fiscalité — TD", type: "cours", dayOfWeek: 5, startTime: "09:00", endTime: "11:00", location: "Salle 204" },
    { title: "Contrôle de gestion — TD", type: "cours", dayOfWeek: 5, startTime: "11:15", endTime: "12:45", location: "Salle 301" },
    { title: "Muscu — Push", type: "muscu", dayOfWeek: 1, startTime: "18:00", endTime: "19:15", location: "Salle de sport", templateId: push },
    { title: "Muscu — Pull", type: "muscu", dayOfWeek: 2, startTime: "18:00", endTime: "19:15", location: "Salle de sport", templateId: pull },
    { title: "Foot en salle", type: "foot", dayOfWeek: 3, startTime: "20:00", endTime: "21:00", location: "Five du centre" },
    { title: "Muscu — Push", type: "muscu", dayOfWeek: 4, startTime: "18:00", endTime: "19:15", location: "Salle de sport", templateId: push },
    { title: "Muscu — Pull", type: "muscu", dayOfWeek: 5, startTime: "17:00", endTime: "18:15", location: "Salle de sport", templateId: pull },
    { title: "Foot terrain", type: "foot", dayOfWeek: 6, startTime: "10:00", endTime: "11:30", location: "Stade municipal" },
    { title: "Muscu — Push léger", type: "muscu", dayOfWeek: 6, startTime: "16:00", endTime: "17:00", location: "Salle de sport", templateId: push },
    { title: "Marche inclinée 20 min (8-10 %, 5 km/h)", type: "autre", dayOfWeek: 7, startTime: "10:30", endTime: "10:50", location: "Salle de sport" },
    { title: "Marche inclinée 20 min", type: "autre", dayOfWeek: 2, startTime: "19:15", endTime: "19:35", location: "Salle de sport" },
    { title: "Marche inclinée 20 min", type: "autre", dayOfWeek: 4, startTime: "19:15", endTime: "19:35", location: "Salle de sport" },
  ];
  for (let d = 1; d <= 7; d++) {
    events.push({ title: "Petit-déjeuner", type: "repas", dayOfWeek: d, startTime: "07:30", endTime: "08:00" });
    events.push({ title: "Déjeuner", type: "repas", dayOfWeek: d, startTime: "12:45", endTime: "13:30" });
    events.push({ title: "Collation pré-séance", type: "repas", dayOfWeek: d, startTime: "16:30", endTime: "16:45", notes: "Skyr + banane ou shake" });
    events.push({ title: "Dîner", type: "repas", dayOfWeek: d, startTime: "20:00", endTime: "20:45" });
  }
  await addMany(
    "events",
    events.map((e) => ({ ...e, date: null, location: e.location ?? null, notes: e.notes ?? null, templateId: e.templateId ?? null })),
  );

  // ---------- Historique de séances (3 semaines, progression réaliste) ----------
  const best = new Map<number, number>();
  let t0 = Date.now() - 22 * 86_400_000;
  for (let back = 21; back >= 1; back--) {
    const day = addDays(today, -back);
    const tplByDay: Record<number, [number, string, Plan] | undefined> = {
      1: [push, "Push — Pecs / Épaules / Triceps", pushPlan],
      2: [pull, "Pull — Dos / Biceps", pullPlan],
      4: [push, "Push — Pecs / Épaules / Triceps", pushPlan],
      5: [pull, "Pull — Dos / Biceps", pullPlan],
    };
    const entry = tplByDay[isoDayOfWeek(day)];
    if (!entry) continue;
    const [tplId, tplName, plan] = entry;
    const progress = Math.floor((21 - back) / 7);
    const workoutId = await add("workouts", { date: day, name: tplName, templateId: tplId, notes: null });
    const rows: NewRow<"sets">[] = [];
    let order = 0;
    for (const [name, sets, rmin, rmax, start] of plan) {
      const exerciseId = ex.get(name)!;
      const weight = name === "Tractions" ? 0 : start + (progress >= 2 && start >= 40 ? 2.5 : 0);
      for (let s = 0; s < sets; s++) {
        const reps = Math.max(rmin, Math.min(rmax, (progress >= 2 && start >= 40 ? rmin : rmin + progress) - (s === sets - 1 ? 1 : 0)));
        const r = name === "Tractions" ? Math.min(rmax, 6 + progress - (s >= 2 ? 1 : 0)) : reps;
        const score = weight > 0 ? e1rm(weight, r) : r;
        const isPR = score > (best.get(exerciseId) ?? 0) && best.has(exerciseId);
        if (score > (best.get(exerciseId) ?? 0)) best.set(exerciseId, score);
        rows.push({ workoutId, exerciseId, order: order++, weightKg: weight, reps: r, rpe: s === sets - 1 ? 9 : 8, note: null, isPR, createdAt: (t0 += 60_000) });
      }
    }
    await addMany("sets", rows);
  }

  // ---------- Cardio & foot ----------
  const acts: [number, string, number, string, number | null][] = [
    [-11, "foot_salle", 60, "elevee", null],
    [-8, "foot_terrain", 90, "moderee", null],
    [-6, "marche_inclinee", 20, "moderee", 1.7],
    [-4, "foot_salle", 60, "moderee", null],
    [-2, "marche_inclinee", 20, "moderee", 1.7],
  ];
  await addMany(
    "activities",
    acts.map(([off, type, durationMin, intensity, distanceKm]) => ({
      date: addDays(today, off),
      type,
      durationMin,
      intensity,
      distanceKm,
      notes: null,
      kcal: estimateKcal(type, intensity, durationMin, 74.5, distanceKm),
    })),
  );

  // ---------- Journal du jour : petit-déjeuner déjà saisi ----------
  const breakfast: [string, number][] = [
    ["flocons_avoine", 80],
    ["lait", 250],
    ["banane", 120],
    ["whey", 30],
  ];
  await addMany(
    "foodEntries",
    breakfast.map(([key, grams]) => {
      const f = FOOD_BY_KEY.get(key)!;
      const r = grams / 100;
      return {
        date: today,
        time: "07:45",
        mealType: "petit_dej",
        name: f.name,
        grams,
        kcal: Math.round(f.kcal * r),
        protein: Math.round(f.protein * r * 10) / 10,
        carbs: Math.round(f.carbs * r * 10) / 10,
        fat: Math.round(f.fat * r * 10) / 10,
        source: "manuel",
      };
    }),
  );
}
