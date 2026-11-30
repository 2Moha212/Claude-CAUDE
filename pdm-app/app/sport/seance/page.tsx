"use client";

import SpotifyCard from "@/components/Spotify";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Trash2 } from "lucide-react";
import { Empty, Loading } from "@/components/ui";
import SetLogger, { type PlanItem } from "@/components/SetLogger";
import { all, get } from "@/lib/idb";
import { exerciseAdvice } from "@/lib/progress";
import { formatDayLong } from "@/lib/dates";
import { int } from "@/lib/format";
import { deleteWorkout } from "@/lib/actions/sport";
import { useData } from "@/lib/useData";

export default function WorkoutPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Workout />
    </Suspense>
  );
}

async function load(id: number) {
  const workout = await get("workouts", id);
  if (!workout) return null;
  const [allSets, exercises, tplEx] = await Promise.all([all("sets"), all("exercises"), all("templateExercises")]);
  const exById = new Map(exercises.map((e) => [e.id, e]));
  const sets = allSets.filter((s) => s.workoutId === id).sort((a, b) => a.order - b.order);

  // Exercices prévus par le modèle + ceux ajoutés librement pendant la séance.
  const planned = tplEx.filter((x) => workout.templateId !== null && x.templateId === workout.templateId).sort((a, b) => a.order - b.order);
  const extraIds = [...new Set(sets.map((s) => s.exerciseId))].filter((eid) => !planned.some((p) => p.exerciseId === eid));
  const hidden = new Set(workout.hidden ?? []);
  const added = (workout.extra ?? []).filter((eid) => !planned.some((p) => p.exerciseId === eid) && !extraIds.includes(eid));
  let rows = [
    ...planned.map((p) => ({ exerciseId: p.exerciseId, name: exById.get(p.exerciseId)?.name ?? "?", targetSets: p.targetSets, repsMin: p.targetRepsMin, repsMax: p.targetRepsMax })),
    ...[...extraIds, ...added].map((eid) => ({ exerciseId: eid, name: exById.get(eid)?.name ?? "?", targetSets: 3, repsMin: 8, repsMax: 12 })),
  ].filter((r) => !hidden.has(r.exerciseId) || sets.some((s) => s.exerciseId === r.exerciseId));
  // Ordre choisi pendant la séance (exercices déplacés) ; les autres gardent l'ordre de la séance type.
  const order = workout.order ?? [];
  rows = [...rows].sort((a, b) => {
    const ia = order.indexOf(a.exerciseId);
    const ib = order.indexOf(b.exerciseId);
    return (ia === -1 ? 1000 + rows.indexOf(a) : ia) - (ib === -1 ? 1000 + rows.indexOf(b) : ib);
  });

  const plan: PlanItem[] = await Promise.all(
    rows.map(async (r) => {
      const { history, advice } = await exerciseAdvice(r.exerciseId, r.repsMin, r.repsMax, workout.id);
      const prev = history.filter((h) => h.date <= workout.date).at(-1);
      return {
        ...r,
        last: prev ? { date: prev.date, sets: prev.sets.map((s) => ({ weightKg: s.weightKg, reps: s.reps })) } : null,
        advice,
        done: sets.filter((s) => s.exerciseId === r.exerciseId).map((s) => ({ id: s.id, weightKg: s.weightKg, reps: s.reps, rpe: s.rpe, isPR: s.isPR, note: s.note })),
      };
    }),
  );
  return { workout, sets, plan, exerciseNames: exercises.map((e) => e.name).sort((a, b) => a.localeCompare(b, "fr")), hasTemplate: workout.templateId !== null };
}

function Workout() {
  const router = useRouter();
  const id = Number(useSearchParams().get("id"));
  const data = useData(() => load(id), [id]);

  if (data === undefined) return <Loading />;
  if (data === null)
    return (
      <div className="pt-6">
        <Empty>
          Séance introuvable.{" "}
          <Link href="/sport/" className="text-accent">
            Retour au sport
          </Link>
        </Empty>
      </div>
    );

  const { workout, sets, plan, exerciseNames, hasTemplate } = data;
  const volume = sets.reduce((a, s) => a + s.weightKg * s.reps, 0);

  return (
    <>
      <header className="flex items-center gap-2 pb-2 pt-5">
        <Link href="/sport/" className="btn-icon" aria-label="Retour">
          <ChevronLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{workout.name}</h1>
          <p className="text-xs text-muted first-letter:uppercase">
            {formatDayLong(workout.date)} · {sets.length} séries · {int(volume)} kg
          </p>
        </div>
        <button
          className="btn-icon text-danger"
          aria-label="Supprimer la séance"
          onClick={async () => {
            if (!confirm("Supprimer cette séance et toutes ses séries ?")) return;
            await deleteWorkout(workout.id);
            router.replace("/sport/");
          }}
        >
          <Trash2 size={16} />
        </button>
      </header>
      <SpotifyCard />
      <SetLogger key={workout.id} workoutId={workout.id} plan={plan} exerciseNames={exerciseNames} notes={workout.notes ?? ""} hasTemplate={hasTemplate} />
    </>
  );
}
