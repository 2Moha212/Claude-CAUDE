import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { exerciseAdvice } from "@/lib/progress";
import { formatDayLong } from "@/lib/dates";
import { int } from "@/lib/format";
import SetLogger, { type PlanItem } from "@/components/SetLogger";
import { deleteWorkout } from "@/app/actions/sport";

export const dynamic = "force-dynamic";

export default async function WorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workout = await prisma.workout.findUnique({
    where: { id: Number(id) },
    include: {
      sets: { include: { exercise: true }, orderBy: { order: "asc" } },
      template: { include: { exercises: { include: { exercise: true }, orderBy: { order: "asc" } } } },
    },
  });
  if (!workout) notFound();

  const allExercises = await prisma.exercise.findMany({ orderBy: { name: "asc" }, select: { name: true } });

  // Exercices prévus par le modèle + ceux ajoutés librement pendant la séance.
  const planned = workout.template?.exercises ?? [];
  const extraIds = [...new Set(workout.sets.map((s) => s.exerciseId))].filter((eid) => !planned.some((p) => p.exerciseId === eid));
  const rows = [
    ...planned.map((p) => ({ exerciseId: p.exerciseId, name: p.exercise.name, targetSets: p.targetSets, repsMin: p.targetRepsMin, repsMax: p.targetRepsMax })),
    ...extraIds.map((eid) => {
      const s = workout.sets.find((x) => x.exerciseId === eid)!;
      return { exerciseId: eid, name: s.exercise.name, targetSets: 3, repsMin: 8, repsMax: 12 };
    }),
  ];

  const plan: PlanItem[] = await Promise.all(
    rows.map(async (r) => {
      const { history, advice } = await exerciseAdvice(r.exerciseId, r.repsMin, r.repsMax, workout.id);
      const prev = history.filter((h) => h.date <= workout.date).at(-1);
      return {
        ...r,
        last: prev ? { date: prev.date, sets: prev.sets.map((s) => ({ weightKg: s.weightKg, reps: s.reps })) } : null,
        advice,
        done: workout.sets
          .filter((s) => s.exerciseId === r.exerciseId)
          .map((s) => ({ id: s.id, weightKg: s.weightKg, reps: s.reps, rpe: s.rpe, isPR: s.isPR, note: s.note })),
      };
    }),
  );

  const volume = workout.sets.reduce((a, s) => a + s.weightKg * s.reps, 0);

  return (
    <>
      <header className="flex items-center gap-2 pb-2 pt-5">
        <Link href="/sport" className="btn-icon" aria-label="Retour">
          <ChevronLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold">{workout.name}</h1>
          <p className="text-xs text-muted first-letter:uppercase">
            {formatDayLong(workout.date)} · {workout.sets.length} séries · {int(volume)} kg
          </p>
        </div>
        <form action={deleteWorkout.bind(null, workout.id)}>
          <button className="btn-icon text-danger" aria-label="Supprimer la séance">
            <Trash2 size={16} />
          </button>
        </form>
      </header>
      <SetLogger workoutId={workout.id} plan={plan} exerciseNames={allExercises.map((e) => e.name)} notes={workout.notes ?? ""} />
    </>
  );
}
