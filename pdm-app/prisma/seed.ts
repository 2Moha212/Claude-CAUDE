import { PrismaClient } from "@prisma/client";
import { FOOD_BY_KEY } from "../lib/foods";
import { addDays, isoDayOfWeek, startOfWeek, toDayString } from "../lib/dates";
import { e1rm, estimateKcal } from "../lib/sport";

const prisma = new PrismaClient();

async function main() {
  // Repart d'une base vide (ordre imposé par les clés étrangères).
  await prisma.workoutSet.deleteMany();
  await prisma.workout.deleteMany();
  await prisma.scheduleEvent.deleteMany();
  await prisma.templateExercise.deleteMany();
  await prisma.workoutTemplate.deleteMany();
  await prisma.exercise.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.foodEntry.deleteMany();
  await prisma.pantryItem.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.weightLog.deleteMany();
  await prisma.profile.deleteMany();

  const today = toDayString();

  // ---------- Profil PDM ----------
  await prisma.profile.create({
    data: {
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
      budgetAmount: 65,
      budgetPeriod: "week",
    },
  });
  // ~+0,35 kg / mois sur 8 semaines, avec du bruit réaliste
  for (let w = 8; w >= 0; w--) {
    const noise = [0.2, -0.1, 0.1, -0.2, 0.15, 0, -0.05, 0.1, 0][w];
    await prisma.weightLog.create({ data: { date: addDays(today, -w * 7), weightKg: Math.round((74.5 - w * 0.09 + noise) * 10) / 10 } });
  }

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
  for (const [key, quantity, quantityBought, pricePaid] of pantry) {
    const f = FOOD_BY_KEY.get(key)!;
    await prisma.pantryItem.create({
      data: {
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
      },
    });
  }

  // ---------- Dépenses de courses ----------
  const monday = startOfWeek(today);
  const expenses: [number, number, string, string | null][] = [
    [-7, 38.4, "Lidl", "Grosses courses"],
    [-4, 12.9, "Carrefour City", null],
    [0, 31.7, "Lidl", "Viande + féculents"],
    [Math.min(2, Math.max(0, isoDayOfWeek(today) - 1)), 9.3, "Boulangerie / marché", "Fruits"],
  ];
  for (const [offset, amount, store, note] of expenses) {
    const date = addDays(monday, offset);
    if (date <= today) await prisma.expense.create({ data: { date, amount, store, note } });
  }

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
  for (const [name, muscleGroup] of exercises) {
    const e = await prisma.exercise.create({ data: { name, muscleGroup } });
    ex.set(name, e.id);
  }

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

  const push = await prisma.workoutTemplate.create({ data: { name: "Push — Pecs / Épaules / Triceps" } });
  const pull = await prisma.workoutTemplate.create({ data: { name: "Pull — Dos / Biceps" } });
  for (const [tpl, plan] of [
    [push, pushPlan],
    [pull, pullPlan],
  ] as const) {
    let order = 0;
    for (const [name, sets, rmin, rmax] of plan) {
      await prisma.templateExercise.create({
        data: { templateId: tpl.id, exerciseId: ex.get(name)!, order: order++, targetSets: sets, targetRepsMin: rmin, targetRepsMax: rmax },
      });
    }
  }

  // ---------- Emploi du temps (récurrent chaque semaine) ----------
  type Ev = { title: string; type: string; dayOfWeek: number; startTime: string; endTime: string; location?: string; templateId?: number; notes?: string };
  const events: Ev[] = [
    // Cours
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
    // Sport
    { title: "Muscu — Push", type: "muscu", dayOfWeek: 1, startTime: "18:00", endTime: "19:15", location: "Salle de sport", templateId: push.id },
    { title: "Muscu — Pull", type: "muscu", dayOfWeek: 2, startTime: "18:00", endTime: "19:15", location: "Salle de sport", templateId: pull.id },
    { title: "Foot en salle", type: "foot", dayOfWeek: 3, startTime: "20:00", endTime: "21:00", location: "Five du centre" },
    { title: "Muscu — Push", type: "muscu", dayOfWeek: 4, startTime: "18:00", endTime: "19:15", location: "Salle de sport", templateId: push.id },
    { title: "Muscu — Pull", type: "muscu", dayOfWeek: 5, startTime: "17:00", endTime: "18:15", location: "Salle de sport", templateId: pull.id },
    { title: "Foot terrain", type: "foot", dayOfWeek: 6, startTime: "10:00", endTime: "11:30", location: "Stade municipal" },
    { title: "Muscu — Push léger", type: "muscu", dayOfWeek: 6, startTime: "16:00", endTime: "17:00", location: "Salle de sport", templateId: push.id },
    { title: "Marche inclinée 20 min (8-10 %, 5 km/h)", type: "autre", dayOfWeek: 7, startTime: "10:30", endTime: "10:50", location: "Salle de sport" },
    { title: "Marche inclinée 20 min", type: "autre", dayOfWeek: 2, startTime: "19:15", endTime: "19:35", location: "Salle de sport" },
    { title: "Marche inclinée 20 min", type: "autre", dayOfWeek: 4, startTime: "19:15", endTime: "19:35", location: "Salle de sport" },
  ];
  // Rappels repas tous les jours
  for (let d = 1; d <= 7; d++) {
    events.push({ title: "Petit-déjeuner", type: "repas", dayOfWeek: d, startTime: "07:30", endTime: "08:00" });
    events.push({ title: "Déjeuner", type: "repas", dayOfWeek: d, startTime: "12:45", endTime: "13:30" });
    events.push({ title: "Collation pré-séance", type: "repas", dayOfWeek: d, startTime: "16:30", endTime: "16:45", notes: "Skyr + banane ou shake" });
    events.push({ title: "Dîner", type: "repas", dayOfWeek: d, startTime: "20:00", endTime: "20:45" });
  }
  for (const e of events) await prisma.scheduleEvent.create({ data: e });

  // ---------- Historique de séances (3 semaines, progression réaliste) ----------
  const best = new Map<number, number>();
  for (let back = 21; back >= 1; back--) {
    const day = addDays(today, -back);
    const dow = isoDayOfWeek(day);
    const tplByDay: Record<number, [typeof push, Plan] | undefined> = {
      1: [push, pushPlan],
      2: [pull, pullPlan],
      4: [push, pushPlan],
      5: [pull, pullPlan],
    };
    const entry = tplByDay[dow];
    if (!entry) continue;
    const [tpl, plan] = entry;
    const progress = Math.floor((21 - back) / 7); // semaine 0, 1, 2
    const workout = await prisma.workout.create({ data: { date: day, name: tpl.name, templateId: tpl.id } });
    let order = 0;
    for (const [name, sets, rmin, rmax, start] of plan) {
      const exerciseId = ex.get(name)!;
      // double progression : +1 rep par semaine, et +2,5 kg la 3e semaine sur les polyarticulaires
      const weight = name === "Tractions" ? 0 : start + (progress >= 2 && start >= 40 ? 2.5 : 0);
      for (let s = 0; s < sets; s++) {
        const reps = Math.max(rmin, Math.min(rmax, (progress >= 2 && start >= 40 ? rmin : rmin + progress) - (s === sets - 1 ? 1 : 0)));
        const r = name === "Tractions" ? Math.min(rmax, 6 + progress - (s >= 2 ? 1 : 0)) : reps;
        const score = weight > 0 ? e1rm(weight, r) : r;
        const isPR = score > (best.get(exerciseId) ?? 0) && best.has(exerciseId);
        if (score > (best.get(exerciseId) ?? 0)) best.set(exerciseId, score);
        await prisma.workoutSet.create({
          data: { workoutId: workout.id, exerciseId, order: order++, weightKg: weight, reps: r, rpe: s === sets - 1 ? 9 : 8, isPR },
        });
      }
    }
  }

  // ---------- Cardio & foot ----------
  const weight = 74.5;
  const acts: [number, string, number, string, number | null][] = [
    [-11, "foot_salle", 60, "elevee", null],
    [-8, "foot_terrain", 90, "moderee", null],
    [-6, "marche_inclinee", 20, "moderee", 1.7],
    [-4, "foot_salle", 60, "moderee", null],
    [-2, "marche_inclinee", 20, "moderee", 1.7],
  ];
  for (const [off, type, durationMin, intensity, distanceKm] of acts) {
    await prisma.activity.create({
      data: { date: addDays(today, off), type, durationMin, intensity, distanceKm, kcal: estimateKcal(type, intensity, durationMin, weight, distanceKm) },
    });
  }

  // ---------- Journal du jour : petit-déjeuner déjà saisi ----------
  const breakfast: [string, number][] = [
    ["flocons_avoine", 80],
    ["lait", 250],
    ["banane", 120],
    ["whey", 30],
  ];
  for (const [key, grams] of breakfast) {
    const f = FOOD_BY_KEY.get(key)!;
    const r = grams / 100;
    await prisma.foodEntry.create({
      data: {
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
      },
    });
  }

  console.log("Base de démonstration prête ✔");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
