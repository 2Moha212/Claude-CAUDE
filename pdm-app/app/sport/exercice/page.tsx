"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, Trophy } from "lucide-react";
import { Empty, Loading } from "@/components/ui";
import { all, get } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { exerciseAdvice } from "@/lib/progress";
import { formatDayShort } from "@/lib/dates";
import { int, num1 } from "@/lib/format";

export default function ExercisePage() {
  return (
    <Suspense fallback={<Loading />}>
      <ExerciseView />
    </Suspense>
  );
}

async function load(id: number) {
  const exercise = await get("exercises", id);
  if (!exercise) return null;
  const t = (await all("templateExercises")).find((x) => x.exerciseId === id);
  return { exercise, ...(await exerciseAdvice(id, t?.targetRepsMin ?? 8, t?.targetRepsMax ?? 12)) };
}

function ExerciseView() {
  const id = Number(useSearchParams().get("id"));
  const data = useData(() => load(id), [id]);
  if (data === undefined) return <Loading />;
  if (data === null)
    return (
      <div className="pt-6">
        <Empty>Exercice introuvable.</Empty>
      </div>
    );
  const { exercise, history, advice } = data;
  const bodyweight = history.length > 0 && history.every((h) => h.best.weightKg === 0);
  const maxE = Math.max(1, ...history.map((h) => h.e1rm));
  const minE = Math.min(...history.map((h) => h.e1rm), maxE);
  const best = history.reduce<(typeof history)[number] | undefined>((b, h) => (!b || h.e1rm > b.e1rm ? h : b), undefined);

  return (
    <>
      <header className="flex items-center gap-2 pb-2 pt-5">
        <Link href="/sport/" className="btn-icon" aria-label="Retour">
          <ChevronLeft size={18} />
        </Link>
        <div>
          <h1 className="text-xl font-bold">{exercise.name}</h1>
          <p className="text-xs text-muted">{exercise.muscleGroup}</p>
        </div>
      </header>

      <section className="card space-y-1">
        <p className="text-xs text-muted">{bodyweight ? "Meilleur nombre de reps (poids du corps)" : "1RM estimé (Epley) — meilleure série de chaque séance"}</p>
        <p className="text-3xl font-bold tabular-nums">{best ? (bodyweight ? `${best.e1rm} reps` : `${num1(best.e1rm)} kg`) : "—"}</p>
        <p className="text-sm">{advice.message}</p>
        {advice.suggestion && (
          <p className="text-sm text-accent">
            Prochaine séance : {num1(advice.suggestion.weightKg)} kg × {advice.suggestion.reps}
          </p>
        )}
        {history.length > 1 && (
          <div className="flex h-24 items-end gap-1 pt-3" aria-label="Évolution du 1RM estimé">
            {history.slice(-14).map((h) => (
              <div key={h.workoutId} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${h.date} : ${num1(h.e1rm)} kg`}>
                <div
                  className={`w-full rounded-t ${h.hasPR ? "bg-carbs" : "bg-accent/70"}`}
                  style={{ height: `${maxE === minE ? 60 : 20 + ((h.e1rm - minE) / (maxE - minE)) * 80}%` }}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <h2 className="section-title">Historique</h2>
      <ul className="card divide-y divide-line p-0">
        {[...history].reverse().map((h) => (
          <li key={h.workoutId}>
            <Link href={`/sport/seance/?id=${h.workoutId}`} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="w-14 text-xs text-muted">{formatDayShort(h.date)}</span>
              <span className="min-w-0 flex-1 truncate tabular-nums">{h.sets.map((s) => `${s.weightKg}×${s.reps}`).join(" · ")}</span>
              {h.hasPR && <Trophy size={14} className="text-carbs" />}
              <span className="text-xs tabular-nums text-muted">{int(h.volume)} kg</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
