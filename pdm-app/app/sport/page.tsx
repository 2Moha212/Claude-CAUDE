"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight, Flame, Play, Trash2, TrendingDown, TrendingUp, Trophy, Minus } from "lucide-react";
import { Empty, Loading, PageHeader, Tabs } from "@/components/ui";
import StartWorkout from "@/components/StartWorkout";
import SleepSection from "@/components/SleepSection";
import { applyWalkSettings, walkSettings } from "@/lib/walk";
import { inclineWalkKcal } from "@/lib/sport";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { getProfile } from "@/lib/data";
import { addDays, formatDayShort, startOfWeek, toDayString } from "@/lib/dates";
import { int, num1 } from "@/lib/format";
import { ACTIVITY_TYPES, INTENSITIES, overloadAdvice, bestSet, type ActivityType, type Intensity } from "@/lib/sport";
import { addActivity, deleteActivity } from "@/lib/actions/sport";

export default function SportPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Sport />
    </Suspense>
  );
}

function Sport() {
  const t = useSearchParams().get("tab");
  const tab = t === "cardio" || t === "sommeil" ? t : "muscu";
  return (
    <>
      <PageHeader
        title="Sport"
        subtitle="Musculation, cardio, foot et récupération"
        action={
          <Link href="/progres/?tab=muscu" className="chip border-accent/50 text-accent">
            Bilan du mois
          </Link>
        }
      />
      <Tabs
        base="/sport/"
        current={tab}
        tabs={[
          { key: "muscu", label: "Musculation" },
          { key: "cardio", label: "Cardio & Foot" },
          { key: "sommeil", label: "Sommeil" },
        ]}
      />
      {tab === "muscu" ? <Muscu /> : tab === "cardio" ? <Cardio /> : <SleepSection />}
    </>
  );
}

async function loadMuscu() {
  const [tpls, tplEx, allWorkouts, sets, exs] = await Promise.all([all("templates"), all("templateExercises"), all("workouts"), all("sets"), all("exercises")]);
  const exById = new Map(exs.map((e) => [e.id, e]));
  const wById = new Map(allWorkouts.map((w) => [w.id, w]));
  const templates = tpls.map((t) => ({
    ...t,
    exercises: tplEx
      .filter((x) => x.templateId === t.id)
      .sort((a, b) => a.order - b.order)
      .map((x) => ({ ...x, exercise: exById.get(x.exerciseId)! }))
      .filter((x) => x.exercise),
  }));
  const workouts = [...allWorkouts]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .slice(0, 12)
    .map((w) => ({ ...w, sets: sets.filter((s) => s.workoutId === w.id) }));
  const exercises = exs
    .sort((a, b) => a.name.localeCompare(b.name, "fr"))
    .map((e) => ({
      ...e,
      sets: sets.filter((s) => s.exerciseId === e.id && wById.has(s.workoutId)).map((s) => ({ ...s, workout: wById.get(s.workoutId)! })),
      templates: tplEx.filter((x) => x.exerciseId === e.id),
    }));
  return { templates, workouts, exercises };
}

function Muscu() {
  const today = toDayString();
  const [freeName, setFreeName] = useState("");
  const data = useData(loadMuscu, []);
  if (!data) return <Loading />;
  const { templates, workouts, exercises } = data;

  const progress = exercises
    .filter((e) => e.sets.length > 0)
    .map((e) => {
      const byW = new Map<number, { date: string; sets: typeof e.sets }>();
      for (const s of e.sets) {
        const g = byW.get(s.workoutId) ?? { date: s.workout.date, sets: [] };
        g.sets.push(s);
        byW.set(s.workoutId, g);
      }
      const sessions = [...byW.values()].sort((a, b) => a.date.localeCompare(b.date));
      const t = e.templates[0];
      const advice = overloadAdvice(
        sessions.map((s) => s.sets),
        t?.targetRepsMin ?? 8,
        t?.targetRepsMax ?? 12,
      );
      const best = bestSet(e.sets)!;
      return { e, advice, best, last: sessions[sessions.length - 1].date };
    })
    .sort((a, b) => b.last.localeCompare(a.last));

  return (
    <div className="space-y-3 pt-2">
      <section className="card space-y-2">
        <p className="text-sm font-semibold">Démarrer une séance</p>
        {templates.map((t) => (
          <StartWorkout key={t.id} templateId={t.id} className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2 p-3 text-left active:scale-[0.99]">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-ink">
                <Play size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{t.name}</span>
                <span className="block truncate text-xs text-muted">{t.exercises.map((x) => x.exercise.name).join(" · ")}</span>
              </span>
          </StartWorkout>
        ))}
        <div className="flex gap-2">
          <input value={freeName} onChange={(e) => setFreeName(e.target.value)} placeholder="Séance libre (ex : Jambes)" className="input" />
          <StartWorkout name={freeName} className="btn-ghost shrink-0">
            Créer
          </StartWorkout>
        </div>
      </section>

      <h2 className="section-title">Séances récentes</h2>
      {workouts.length === 0 ? (
        <Empty>Aucune séance enregistrée.</Empty>
      ) : (
        <ul className="card divide-y divide-line p-0">
          {workouts.map((w) => {
            const vol = w.sets.reduce((a, s) => a + s.weightKg * s.reps, 0);
            const prs = w.sets.filter((s) => s.isPR).length;
            return (
              <li key={w.id}>
                <Link href={`/sport/seance/?id=${w.id}`} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-12 shrink-0 text-center">
                    <p className="text-xs text-muted">{w.date === today ? "auj." : formatDayShort(w.date)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{w.name}</p>
                    <p className="text-xs text-muted">
                      {w.sets.length} séries · {int(vol)} kg de volume
                    </p>
                  </div>
                  {prs > 0 && (
                    <span className="chip border-carbs/40 text-carbs">
                      <Trophy size={12} /> {prs}
                    </span>
                  )}
                  <ChevronRight size={16} className="text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="section-title">Progression par exercice</h2>
      <ul className="card divide-y divide-line p-0">
        {progress.map(({ e, advice, best }) => (
          <li key={e.id}>
            <Link href={`/sport/exercice/?id=${e.id}`} className="flex items-center gap-3 px-4 py-3">
              {advice.status === "progression" ? (
                <TrendingUp size={18} className="text-ok" />
              ) : advice.status === "regression" ? (
                <TrendingDown size={18} className="text-danger" />
              ) : (
                <Minus size={18} className="text-warn" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{e.name}</p>
                <p className="truncate text-xs text-muted">
                  Record {num1(best.weightKg)} kg × {best.reps}
                  {advice.suggestion && ` · prochain : ${num1(advice.suggestion.weightKg)} kg × ${advice.suggestion.reps}`}
                </p>
              </div>
              <ChevronRight size={16} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Cardio() {
  const [formType, setFormType] = useState("foot_salle");
  const data = useData(async () => {
    const today = toDayString();
    const [profile, acts] = await Promise.all([getProfile(), all("activities")]);
    const activities = acts.filter((a) => a.date >= addDays(today, -30)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    return { today, profile, activities };
  }, []);
  if (!data) return <Loading />;
  const { today, profile, activities } = data;
  const walk = walkSettings(profile);
  const weekStart = startOfWeek(today);
  const week = activities.filter((a) => a.date >= weekStart);
  const weekKcal = week.reduce((a, x) => a + x.kcal, 0);
  const weekMin = week.reduce((a, x) => a + x.durationMin, 0);

  return (
    <div className="space-y-3 pt-2">
      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-xs text-muted">Cette semaine</p>
          <p className="text-2xl font-bold tabular-nums">{weekMin} min</p>
          <p className="text-xs text-muted">{week.length} activités</p>
        </div>
        <div className="card">
          <p className="flex items-center gap-1 text-xs text-muted">
            <Flame size={12} /> Dépense estimée
          </p>
          <p className="text-2xl font-bold tabular-nums text-warn">{int(weekKcal)}</p>
          <p className="text-xs text-muted">kcal cette semaine</p>
        </div>
      </div>

      <WalkSettingsCard profile={profile} />

      <form action={addActivity} className="card space-y-3" onChange={(e) => {
        const t = e.target as unknown as HTMLInputElement;
        if (t.name === "type") setFormType(t.value);
      }}>
        <p className="text-sm font-semibold">Ajouter une activité</p>
        <div className="grid grid-cols-3 gap-1.5">
          {Object.entries(ACTIVITY_TYPES).map(([k, v], i) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="type" value={k} defaultChecked={i === 0} className="peer sr-only" />
              <span className="block rounded-xl border border-line bg-surface-2 px-2 py-2 text-center text-xs peer-checked:border-accent peer-checked:text-accent">
                {v.label}
              </span>
            </label>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {Object.entries(INTENSITIES).map(([k, v]) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="intensity" value={k} defaultChecked={k === "moderee"} className="peer sr-only" />
              <span className="block rounded-xl border border-line bg-surface-2 px-2 py-2 text-center text-xs peer-checked:border-accent peer-checked:text-accent">
                {v}
              </span>
            </label>
          ))}
        </div>
        {formType === "marche_inclinee" && (
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-2 p-2">
            <label>
              <span className="label">Pente (%)</span>
              <input name="incline" inputMode="decimal" defaultValue={walk.incline} className="input" />
            </label>
            <label>
              <span className="label">Vitesse (km/h)</span>
              <input name="speed" inputMode="decimal" defaultValue={walk.speed} className="input" />
            </label>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <label>
            <span className="label">Durée (min)</span>
            <input key={formType} name="durationMin" type="number" inputMode="numeric" defaultValue={formType === "marche_inclinee" ? walk.duration : 60} className="input" />
          </label>
          <label>
            <span className="label">Distance (km)</span>
            <input name="distanceKm" type="number" step="0.1" inputMode="decimal" placeholder="—" className="input" />
          </label>
          <label>
            <span className="label">Date</span>
            <input name="date" type="date" defaultValue={today} className="input px-2" />
          </label>
        </div>
        <input name="notes" placeholder="Notes (score, ressenti…)" className="input" />
        <button className="btn-primary w-full">Enregistrer</button>
        <p className="text-[11px] text-muted">
          Calories nettes estimées via les valeurs MET × {profile.weightKg} kg × durée (hors métabolisme de repos). Elles s&apos;affichent dans ton bilan nutrition du jour.
        </p>
      </form>

      <h2 className="section-title">30 derniers jours</h2>
      {activities.length === 0 ? (
        <Empty>Aucune activité.</Empty>
      ) : (
        <ul className="card divide-y divide-line p-0">
          {activities.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{ACTIVITY_TYPES[a.type as ActivityType]?.label ?? a.type}</p>
                <p className="truncate text-xs text-muted">
                  {a.date === today ? "Aujourd'hui" : formatDayShort(a.date)} · {a.durationMin} min · {INTENSITIES[a.intensity as Intensity] ?? a.intensity}
                  {a.distanceKm ? ` · ${num1(a.distanceKm)} km` : ""}
                  {a.notes ? ` · ${a.notes}` : ""}
                </p>
              </div>
              <span className="font-semibold tabular-nums text-warn">{int(a.kcal)} kcal</span>
              <button className="p-1 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteActivity(a.id)}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Réglages de la marche inclinée (pente, vitesse, durée) : appliqués au planning et au calcul des kcal. */
function WalkSettingsCard({ profile }: { profile: import("@/lib/types").Profile }) {
  const w = walkSettings(profile);
  const [v, setV] = useState({ incline: String(w.incline).replace(".", ","), speed: String(w.speed).replace(".", ","), duration: String(w.duration) });
  const [saved, setSaved] = useState(false);
  const num = (t: string) => parseFloat(t.replace(",", ".")) || 0;
  const kcal = inclineWalkKcal(profile.weightKg, num(v.duration), num(v.incline), num(v.speed));
  return (
    <form
      className="card space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        await applyWalkSettings({ incline: num(v.incline), speed: num(v.speed), duration: Math.max(5, Math.round(num(v.duration))) });
        setSaved(true);
      }}
    >
      <p className="text-sm font-semibold">🚶 Marche inclinée : mes réglages</p>
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["incline", "Pente (%)"],
            ["speed", "Vitesse (km/h)"],
            ["duration", "Durée (min)"],
          ] as const
        ).map(([k, label]) => (
          <label key={k}>
            <span className="label">{label}</span>
            <input className="input text-center font-semibold" inputMode="decimal" value={v[k]} onChange={(e) => (setSaved(false), setV({ ...v, [k]: e.target.value.replace(/[^0-9.,]/g, "") }))} />
          </label>
        ))}
      </div>
      <p className="text-[11px] text-muted">
        ≈ <b className="text-warn">{kcal} kcal</b> par séance pour {profile.weightKg} kg (formule ACSM pente + vitesse). Appliqué aux créneaux du planning et aux marches
        cochées « Fait ».
      </p>
      <button className={saved ? "btn-ghost w-full text-ok" : "btn-ghost w-full"}>{saved ? "✓ Réglages enregistrés" : "Enregistrer"}</button>
    </form>
  );
}
