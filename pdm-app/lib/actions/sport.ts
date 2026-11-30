"use client";

import { add, all, get, notify, remove, update } from "../idb";
import { toDayString } from "../dates";
import { setScore, estimateKcal } from "../sport";
import { getProfile } from "../data";
import { groupOf } from "../exercises";

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : fallback;
}

/** Crée une séance (depuis un modèle ou libre) et renvoie son id. */
export async function createWorkout(input: { templateId?: number | null; name?: string; date?: string }) {
  const tpl = input.templateId ? await get("templates", input.templateId) : undefined;
  const id = await add("workouts", {
    date: input.date || toDayString(),
    name: input.name?.trim() || tpl?.name || "Séance libre",
    templateId: tpl?.id ?? null,
    notes: null,
  });
  notify();
  return id;
}

export async function deleteWorkout(id: number) {
  const sets = (await all("sets")).filter((s) => s.workoutId === id);
  for (const s of sets) await remove("sets", s.id);
  await remove("workouts", id);
  notify();
}

export async function addSet(input: { workoutId: number; exerciseName: string; weightKg: number; reps: number; rpe?: number | null; note?: string | null }) {
  const name = input.exerciseName.trim();
  if (!name || input.reps <= 0) return { ok: false, isPR: false };
  const workout = await get("workouts", input.workoutId);
  if (!workout) return { ok: false, isPR: false };
  const exercises = await all("exercises");
  const exerciseId = exercises.find((e) => e.name.toLowerCase() === name.toLowerCase())?.id ?? (await add("exercises", { name, muscleGroup: groupOf(name) }));

  // Record personnel : meilleur 1RM estimé (ou reps au poids du corps), ou plus lourde charge jamais soulevée.
  const allSets = await all("sets");
  const previous = allSets.filter((s) => s.exerciseId === exerciseId);
  const comparable = previous.filter((s) => (s.weightKg > 0) === (input.weightKg > 0));
  const score = setScore(input.weightKg, input.reps);
  const bestScore = Math.max(0, ...comparable.map((s) => setScore(s.weightKg, s.reps)));
  const bestWeight = Math.max(0, ...previous.map((s) => s.weightKg));
  const isPR = previous.length > 0 && (score > bestScore + 0.01 || input.weightKg > bestWeight);

  await add("sets", {
    workoutId: workout.id,
    exerciseId,
    order: allSets.filter((s) => s.workoutId === workout.id).length,
    weightKg: input.weightKg,
    reps: Math.round(input.reps),
    rpe: input.rpe ?? null,
    note: input.note?.trim() || null,
    isPR,
    createdAt: Date.now(),
  });
  notify();
  return { ok: true, isPR };
}

export async function deleteSet(id: number) {
  await remove("sets", id);
  notify();
}

export async function updateWorkoutNotes(id: number, notes: string) {
  await update("workouts", id, { notes: notes.trim() || null });
  notify();
}

export async function addActivity(fd: FormData) {
  const profile = await getProfile();
  const type = String(fd.get("type") || "foot_salle");
  const intensity = String(fd.get("intensity") || "moderee");
  const durationMin = Math.round(n(fd.get("durationMin"), 60));
  const distanceKm = fd.get("distanceKm") ? n(fd.get("distanceKm")) || null : null;
  if (durationMin <= 0) return;
  await add("activities", {
    date: String(fd.get("date") || toDayString()),
    type,
    intensity,
    durationMin,
    distanceKm,
    notes:
      [type === "marche_inclinee" ? `${n(fd.get("incline"), 12)} % · ${n(fd.get("speed"), 4)} km/h` : null, String(fd.get("notes") || "").trim() || null].filter(Boolean).join(" · ") || null,
    kcal: estimateKcal(type, intensity, durationMin, profile.weightKg, distanceKm, type === "marche_inclinee" ? { incline: n(fd.get("incline"), 12), speed: n(fd.get("speed"), 4) } : undefined),
  });
  notify();
}

export async function deleteActivity(id: number) {
  await remove("activities", id);
  notify();
}

// ---------- Organisation de la séance ----------

async function ensureExercise(name: string) {
  const n = name.trim();
  const found = (await all("exercises")).find((e) => e.name.toLowerCase() === n.toLowerCase());
  return found?.id ?? (await add("exercises", { name: n, muscleGroup: groupOf(n) }));
}

/** Ordre affiché actuel (ids), tel que calculé par la page séance. */
export async function setWorkoutOrder(workoutId: number, order: number[]) {
  await update("workouts", workoutId, { order });
  notify();
}

/** Ajoute un exercice à la séance (sans série pour l'instant), en fin de liste. */
export async function addExerciseToWorkout(workoutId: number, name: string, currentOrder: number[]) {
  if (!name.trim()) return null;
  const w = await get("workouts", workoutId);
  if (!w) return null;
  const id = await ensureExercise(name);
  await update("workouts", workoutId, {
    extra: [...new Set([...(w.extra ?? []), id])],
    hidden: (w.hidden ?? []).filter((x) => x !== id),
    order: [...currentOrder.filter((x) => x !== id), id],
  });
  notify();
  return id;
}

/** Retire un exercice de la séance du jour (sans toucher à la séance type). */
export async function hideExerciseInWorkout(workoutId: number, exerciseId: number) {
  const w = await get("workouts", workoutId);
  if (!w) return;
  await update("workouts", workoutId, {
    hidden: [...new Set([...(w.hidden ?? []), exerciseId])],
    extra: (w.extra ?? []).filter((x) => x !== exerciseId),
    order: (w.order ?? []).filter((x) => x !== exerciseId),
  });
  notify();
}

/** Enregistre l'ordre (et les exercices ajoutés / retirés) de cette séance dans la séance type. */
export async function saveOrderToTemplate(workoutId: number, order: number[]) {
  const w = await get("workouts", workoutId);
  if (!w?.templateId) return false;
  const tplEx = (await all("templateExercises")).filter((x) => x.templateId === w.templateId);
  for (const x of tplEx) if (!order.includes(x.exerciseId)) await remove("templateExercises", x.id);
  for (const [i, exId] of order.entries()) {
    const existing = tplEx.find((x) => x.exerciseId === exId);
    if (existing) await update("templateExercises", existing.id, { order: i });
    else await add("templateExercises", { templateId: w.templateId, exerciseId: exId, order: i, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12 });
  }
  notify();
  return true;
}

/** Corrige la charge / les reps d'une série déjà notée. */
export async function updateSet(id: number, weightKg: number, reps: number) {
  if (reps <= 0) return;
  await update("sets", id, { weightKg, reps: Math.round(reps) });
  notify();
}
