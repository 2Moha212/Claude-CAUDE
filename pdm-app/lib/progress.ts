"use client";

import { all } from "./idb";
import { bestSet, e1rm, overloadAdvice, setScore, volume } from "./sport";
import type { WorkoutSet } from "./types";

/** Historique d'un exercice regroupé par séance (ordre chronologique). */
export async function exerciseHistory(exerciseId: number, excludeWorkoutId?: number) {
  const [sets, workouts] = await Promise.all([all("sets"), all("workouts")]);
  const wById = new Map(workouts.map((w) => [w.id, w]));
  const byWorkout = new Map<number, { date: string; workoutId: number; sets: WorkoutSet[] }>();
  for (const s of sets) {
    if (s.exerciseId !== exerciseId || s.workoutId === excludeWorkoutId) continue;
    const w = wById.get(s.workoutId);
    if (!w) continue;
    const g = byWorkout.get(s.workoutId) ?? { date: w.date, workoutId: w.id, sets: [] };
    g.sets.push(s);
    byWorkout.set(s.workoutId, g);
  }
  return [...byWorkout.values()]
    .sort((a, b) => (a.date === b.date ? a.workoutId - b.workoutId : a.date.localeCompare(b.date)))
    .map((g) => {
      g.sets.sort((a, b) => a.order - b.order);
      const best = bestSet(g.sets)!;
      return { ...g, best, e1rm: best.weightKg > 0 ? e1rm(best.weightKg, best.reps) : setScore(0, best.reps), volume: volume(g.sets), hasPR: g.sets.some((s) => s.isPR) };
    });
}

export async function exerciseAdvice(exerciseId: number, repsMin = 8, repsMax = 12, excludeWorkoutId?: number) {
  const history = await exerciseHistory(exerciseId, excludeWorkoutId);
  return { history, advice: overloadAdvice(history.map((h) => h.sets), repsMin, repsMax) };
}
