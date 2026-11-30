// Valeurs MET (Compendium of Physical Activities) — kcal = MET × poids (kg) × durée (h)
export const ACTIVITY_TYPES = {
  foot_salle: { label: "Foot en salle", met: { faible: 6, moderee: 8, elevee: 10 } },
  foot_terrain: { label: "Foot terrain", met: { faible: 6, moderee: 7.5, elevee: 9.5 } },
  course: { label: "Course à pied", met: { faible: 7, moderee: 9.8, elevee: 11.5 } },
  velo: { label: "Vélo", met: { faible: 4, moderee: 6.8, elevee: 10 } },
  hiit: { label: "HIIT", met: { faible: 6, moderee: 8, elevee: 10 } },
  marche_inclinee: { label: "Marche inclinée", met: { faible: 4.5, moderee: 6, elevee: 7.5 } },
} as const;

export type ActivityType = keyof typeof ACTIVITY_TYPES;

export const INTENSITIES = { faible: "Faible", moderee: "Modérée", elevee: "Élevée" } as const;
export type Intensity = keyof typeof INTENSITIES;

/**
 * Marche en pente (formule ACSM) : VO2 = 0,1 × v + 1,8 × v × pente + 3,5 (ml/kg/min, v en m/min).
 * kcal nettes (sans le métabolisme de repos) = (MET − 1) × poids × heures.
 */
export function inclineWalkKcal(weightKg: number, durationMin: number, inclinePct: number, speedKmh: number) {
  const v = (speedKmh * 1000) / 60;
  const vo2 = 0.1 * v + 1.8 * v * (inclinePct / 100) + 3.5;
  return Math.round((vo2 / 3.5 - 1) * weightKg * (durationMin / 60));
}

export function estimateKcal(type: string, intensity: string, durationMin: number, weightKg: number, distanceKm?: number | null, walk?: { incline: number; speed: number }) {
  if (type === "marche_inclinee" && walk && walk.speed > 0) return inclineWalkKcal(weightKg, durationMin, walk.incline, walk.speed);
  const t = ACTIVITY_TYPES[type as ActivityType] ?? ACTIVITY_TYPES.foot_salle;
  // Pour la course, la distance donne une meilleure estimation (~1 kcal / kg / km).
  if (type === "course" && distanceKm && distanceKm > 0) return Math.round(weightKg * distanceKm * 1.0);
  const met = t.met[intensity as Intensity] ?? t.met.moderee;
  // On retire le métabolisme de repos (1 MET) déjà compté dans le TDEE.
  return Math.round((met - 1) * weightKg * (durationMin / 60));
}

/** 1RM estimé (Epley). */
export function e1rm(weightKg: number, reps: number) {
  if (reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** Score d'une série : 1RM estimé, ou nombre de reps pour un exercice au poids du corps (charge 0). */
export function setScore(weightKg: number, reps: number) {
  return weightKg > 0 ? e1rm(weightKg, reps) : reps;
}

export const MUSCLE_GROUPS = ["Pectoraux", "Dos", "Épaules", "Biceps", "Triceps", "Jambes", "Fessiers", "Abdos", "autre"];

export interface SetLike {
  weightKg: number;
  reps: number;
}

export function bestSet<T extends SetLike>(sets: T[]): T | undefined {
  return sets.reduce<T | undefined>((best, s) => (!best || setScore(s.weightKg, s.reps) > setScore(best.weightKg, best.reps) ? s : best), undefined);
}

export function volume(sets: SetLike[]) {
  return sets.reduce((acc, s) => acc + s.weightKg * s.reps, 0);
}

export type OverloadStatus = "progression" | "stagnation" | "regression" | "nouveau";

export interface OverloadAdvice {
  status: OverloadStatus;
  message: string;
  suggestion?: { weightKg: number; reps: number };
}

/**
 * Compare les séances successives d'un exercice (de la plus ancienne à la plus récente) et propose la charge suivante
 * selon une double progression : on monte les reps jusqu'au haut de la fourchette, puis on ajoute de la charge.
 */
export function overloadAdvice(sessions: SetLike[][], repsMin = 8, repsMax = 12): OverloadAdvice {
  const valid = sessions.filter((s) => s.length > 0);
  if (valid.length === 0) return { status: "nouveau", message: "Premier passage : trouve une charge à RPE 7-8." };
  const last = valid[valid.length - 1];
  const lastBest = bestSet(last)!;
  const step = lastBest.weightKg === 0 ? 0 : lastBest.weightKg >= 40 ? 2.5 : 1;
  const allTop = lastBest.weightKg > 0 && last.every((s) => s.reps >= repsMax);
  const suggestion = allTop
    ? { weightKg: lastBest.weightKg + step, reps: repsMin }
    : { weightKg: lastBest.weightKg, reps: Math.min(repsMax, lastBest.reps + 1) };

  if (valid.length === 1) return { status: "nouveau", message: "Une seule séance enregistrée.", suggestion };

  const scores = valid.map((s) => setScore(bestSet(s)!.weightKg, bestSet(s)!.reps));
  const prev = scores[scores.length - 2];
  const cur = scores[scores.length - 1];
  if (cur > prev * 1.005) {
    return { status: "progression", message: lastBest.weightKg === 0 ? `Surcharge progressive OK (+${cur - prev} rep).` : `Surcharge progressive OK (+${(cur - prev).toFixed(1)} kg de 1RM estimé).`, suggestion };
  }
  const recent = scores.slice(-3);
  if (recent.length === 3 && Math.max(...recent) - Math.min(...recent) < 0.01 * Math.max(...recent)) {
    return {
      status: "stagnation",
      message: "Stagnation sur 3 séances : vérifie sommeil/calories, ou change de fourchette de reps.",
      suggestion,
    };
  }
  if (cur < prev * 0.97) return { status: "regression", message: "En baisse par rapport à la dernière fois (fatigue ?).", suggestion };
  return { status: "stagnation", message: "Stable par rapport à la dernière séance.", suggestion };
}
