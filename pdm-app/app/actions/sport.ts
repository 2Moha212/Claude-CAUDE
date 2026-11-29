"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { toDayString } from "@/lib/dates";
import { setScore, estimateKcal } from "@/lib/sport";
import { getProfile } from "@/lib/data";

function n(v: FormDataEntryValue | null, fallback = 0) {
  const x = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(x) ? x : fallback;
}

export async function createWorkout(fd: FormData) {
  const templateId = fd.get("templateId") ? Number(fd.get("templateId")) : null;
  const tpl = templateId ? await prisma.workoutTemplate.findUnique({ where: { id: templateId } }) : null;
  const w = await prisma.workout.create({
    data: {
      date: String(fd.get("date") || toDayString()),
      name: String(fd.get("name") || "").trim() || tpl?.name || "Séance libre",
      templateId: tpl?.id ?? null,
    },
  });
  revalidatePath("/sport");
  redirect(`/sport/seance/${w.id}`);
}

export async function deleteWorkout(id: number) {
  await prisma.workout.delete({ where: { id } }).catch(() => null);
  revalidatePath("/sport");
  redirect("/sport");
}

export async function addSet(input: { workoutId: number; exerciseName: string; weightKg: number; reps: number; rpe?: number | null; note?: string | null }) {
  const name = input.exerciseName.trim();
  if (!name || input.reps <= 0) return { ok: false, isPR: false };
  const workout = await prisma.workout.findUnique({ where: { id: input.workoutId } });
  if (!workout) return { ok: false, isPR: false };
  const exercise = await prisma.exercise.upsert({ where: { name }, update: {}, create: { name } });

  // Record personnel : meilleur 1RM estimé ou plus lourde charge jamais soulevée sur cet exercice.
  const previous = await prisma.workoutSet.findMany({ where: { exerciseId: exercise.id } });
  const score = setScore(input.weightKg, input.reps);
  const bestScore = Math.max(0, ...previous.filter((s) => (s.weightKg > 0) === (input.weightKg > 0)).map((s) => setScore(s.weightKg, s.reps)));
  const bestWeight = Math.max(0, ...previous.map((s) => s.weightKg));
  const isPR = previous.length > 0 && (score > bestScore + 0.01 || input.weightKg > bestWeight);

  const order = await prisma.workoutSet.count({ where: { workoutId: workout.id } });
  await prisma.workoutSet.create({
    data: {
      workoutId: workout.id,
      exerciseId: exercise.id,
      order,
      weightKg: input.weightKg,
      reps: Math.round(input.reps),
      rpe: input.rpe ?? null,
      note: input.note?.trim() || null,
      isPR,
    },
  });
  revalidatePath(`/sport/seance/${workout.id}`);
  revalidatePath("/sport");
  return { ok: true, isPR };
}

export async function deleteSet(id: number) {
  const s = await prisma.workoutSet.findUnique({ where: { id } });
  if (!s) return;
  await prisma.workoutSet.delete({ where: { id } });
  revalidatePath(`/sport/seance/${s.workoutId}`);
}

export async function updateWorkoutNotes(id: number, notes: string) {
  await prisma.workout.update({ where: { id }, data: { notes: notes.trim() || null } });
  revalidatePath(`/sport/seance/${id}`);
}

export async function addActivity(fd: FormData) {
  const profile = await getProfile();
  const type = String(fd.get("type") || "foot_salle");
  const intensity = String(fd.get("intensity") || "moderee");
  const durationMin = Math.round(n(fd.get("durationMin"), 60));
  const distanceKm = fd.get("distanceKm") ? n(fd.get("distanceKm")) || null : null;
  if (durationMin <= 0) return;
  await prisma.activity.create({
    data: {
      date: String(fd.get("date") || toDayString()),
      type,
      intensity,
      durationMin,
      distanceKm,
      notes: String(fd.get("notes") || "").trim() || null,
      kcal: estimateKcal(type, intensity, durationMin, profile.weightKg, distanceKm),
    },
  });
  revalidatePath("/", "layout");
}

export async function deleteActivity(id: number) {
  await prisma.activity.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
}
