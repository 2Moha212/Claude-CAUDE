import { prisma } from "./db";
import { bestSet, e1rm, overloadAdvice, setScore, volume } from "./sport";

/** Historique d'un exercice regroupé par séance (ordre chronologique). */
export async function exerciseHistory(exerciseId: number, beforeWorkoutId?: number) {
  const sets = await prisma.workoutSet.findMany({
    where: { exerciseId, ...(beforeWorkoutId ? { workoutId: { not: beforeWorkoutId } } : {}) },
    include: { workout: true },
    orderBy: [{ workout: { date: "asc" } }, { order: "asc" }],
  });
  const byWorkout = new Map<number, { date: string; workoutId: number; sets: typeof sets }>();
  for (const s of sets) {
    const g = byWorkout.get(s.workoutId) ?? { date: s.workout.date, workoutId: s.workoutId, sets: [] };
    g.sets.push(s);
    byWorkout.set(s.workoutId, g);
  }
  return [...byWorkout.values()]
    .sort((a, b) => (a.date === b.date ? a.workoutId - b.workoutId : a.date.localeCompare(b.date)))
    .map((g) => {
      const best = bestSet(g.sets)!;
      return { ...g, best, e1rm: best.weightKg > 0 ? e1rm(best.weightKg, best.reps) : setScore(0, best.reps), volume: volume(g.sets), hasPR: g.sets.some((s) => s.isPR) };
    });
}

export async function exerciseAdvice(exerciseId: number, repsMin = 8, repsMax = 12, excludeWorkoutId?: number) {
  const history = await exerciseHistory(exerciseId, excludeWorkoutId);
  return { history, advice: overloadAdvice(history.map((h) => h.sets), repsMin, repsMax) };
}
