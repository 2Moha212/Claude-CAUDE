"use client";

import { add, all, get, notify, remove, update } from "../idb";
import { toDayString } from "../dates";
import { setScore, estimateKcal } from "../sport";
import { getProfile } from "../data";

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
  const exerciseId = exercises.find((e) => e.name.toLowerCase() === name.toLowerCase())?.id ?? (await add("exercises", { name, muscleGroup: "autre" }));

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
    notes: String(fd.get("notes") || "").trim() || null,
    kcal: estimateKcal(type, intensity, durationMin, profile.weightKg, distanceKm),
  });
  notify();
}

export async function deleteActivity(id: number) {
  await remove("activities", id);
  notify();
}
