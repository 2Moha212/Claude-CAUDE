"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { ArrowDown, ArrowUp, Check, ChevronsDown, Pencil, Minus, Plus, Save, Search, Timer, Trash2, Trophy, TrendingDown, TrendingUp, X } from "lucide-react";
import { addExerciseToWorkout, addSet, deleteSet, hideExerciseInWorkout, saveOrderToTemplate, setWorkoutOrder, updateSet, updateWorkoutNotes } from "@/lib/actions/sport";
import { EXERCISES, GROUPS } from "@/lib/exercises";
import type { OverloadAdvice } from "@/lib/sport";
import { formatDayShort } from "@/lib/dates";

export interface PlanItem {
  exerciseId: number;
  name: string;
  targetSets: number;
  repsMin: number;
  repsMax: number;
  last: { date: string; sets: { weightKg: number; reps: number }[] } | null;
  advice: OverloadAdvice;
  done: { id: number; weightKg: number; reps: number; rpe: number | null; isPR: boolean; note: string | null }[];
}

const REST = 120;

export default function SetLogger({ workoutId, plan, exerciseNames, notes, hasTemplate = false }: { workoutId: number; plan: PlanItem[]; exerciseNames: string[]; notes: string; hasTemplate?: boolean }) {
  const allNames = useMemo(() => [...new Set([...exerciseNames, ...EXERCISES.map((e) => e.name)])].sort((a, b) => a.localeCompare(b, "fr")), [exerciseNames]);
  const order = plan.map((p) => p.exerciseId);
  const [picker, setPicker] = useState(false);
  const [savedTpl, setSavedTpl] = useState(false);
  const move = (id: number, to: "up" | "down" | "end") => {
    const i = order.indexOf(id);
    const next = order.filter((x) => x !== id);
    const pos = to === "end" ? next.length : to === "up" ? Math.max(0, i - 1) : Math.min(next.length, i + 1);
    next.splice(pos, 0, id);
    setSavedTpl(false);
    setWorkoutOrder(workoutId, next);
  };
  const firstTodo = plan.find((p) => p.done.length < p.targetSets) ?? plan[0];
  const [exercise, setExercise] = useState(firstTodo?.name ?? "");
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(8);
  const [rpe, setRpe] = useState<number | null>(8);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [restLeft, setRestLeft] = useState<number | null>(null);
  const [wNotes, setWNotes] = useState(notes);
  const [pending, start] = useTransition();

  const panelRef = useRef<HTMLElement>(null);
  const scrollToPanel = () => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function select(p: PlanItem | undefined, name?: string) {
    setExercise(p?.name ?? name ?? "");
    if (!p) return;
    const lastHere = p.done.at(-1);
    const s = lastHere ?? p.advice.suggestion ?? p.last?.sets[0];
    if (s) {
      setWeight(s.weightKg);
      setReps(s.reps);
    } else {
      setReps(p.repsMin);
    }
  }

  // Pré-remplit la première fois avec la suggestion de surcharge progressive.
  useEffect(() => {
    select(firstTodo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (restLeft === null) return;
    if (restLeft <= 0) {
      if ("vibrate" in navigator) navigator.vibrate?.([200, 100, 200]);
      setRestLeft(null);
      return;
    }
    const t = setTimeout(() => setRestLeft((r) => (r === null ? null : r - 1)), 1000);
    return () => clearTimeout(t);
  }, [restLeft]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  function submit() {
    if (!exercise.trim() || reps <= 0) return;
    start(async () => {
      const r = await addSet({ workoutId, exerciseName: exercise, weightKg: weight, reps, rpe, note });
      if (r.isPR) setToast(`🏆 Nouveau record sur ${exercise} : ${weight} kg × ${reps} !`);
      setNote("");
      setRestLeft(REST);
    });
  }

  const current = plan.find((p) => p.name.toLowerCase() === exercise.trim().toLowerCase());

  return (
    <div className="space-y-3">
      {toast && (
        <div className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-carbs px-4 py-3 text-sm font-semibold text-black shadow-xl">
          <Trophy size={18} /> {toast}
        </div>
      )}

      {/* Saisie rapide d'une série — pensée pour le pouce */}
      <section ref={panelRef} className="card scroll-mt-3 space-y-3 border-accent/40">
        <div className="flex items-center gap-2">
          <input list="exercises" className="input py-2 font-semibold" value={exercise} onChange={(e) => setExercise(e.target.value)} placeholder="Exercice" />
          <datalist id="exercises">
            {allNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          {restLeft !== null && (
            <button className="chip shrink-0 border-accent text-accent tabular-nums" onClick={() => setRestLeft(null)}>
              <Timer size={12} /> {Math.floor(restLeft / 60)}:{(restLeft % 60).toString().padStart(2, "0")} <X size={10} />
            </button>
          )}
        </div>
        {current?.advice.suggestion && (
          <p className="text-xs text-muted">
            Objectif : <b className="text-accent">{current.advice.suggestion.weightKg} kg × {current.advice.suggestion.reps}</b> ({current.repsMin}-{current.repsMax} reps)
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Stepper label="Charge (kg)" value={weight} onChange={setWeight} step={2.5} decimals />
          <Stepper label="Reps" value={reps} onChange={(v) => setReps(Math.max(0, Math.round(v)))} step={1} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted">RPE</span>
          {[6, 7, 8, 9, 10].map((v) => (
            <button key={v} onClick={() => setRpe(rpe === v ? null : v)} className={`chip flex-1 justify-center ${rpe === v ? "border-accent text-accent" : ""}`}>
              {v}
            </button>
          ))}
        </div>
        <input className="input py-2 text-sm" placeholder="Note (tempo, sensation…)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn-primary w-full py-3 text-base" disabled={pending || !exercise.trim()} onClick={submit}>
          <Check size={18} /> {pending ? "…" : "Valider la série"}
        </button>
      </section>

      {plan.length === 0 && <p className="text-center text-sm text-muted">Séance libre : choisis un exercice ci-dessus et valide ta première série.</p>}

      {plan.map((p, idx) => {
        const active = p.name === current?.name;
        return (
          <section key={p.exerciseId} className={`card space-y-2 ${active ? "border-accent/60" : ""}`}>
            <div className="flex items-center gap-1">
              <button className="btn-icon h-8 w-8" aria-label="Monter" disabled={idx === 0} onClick={() => move(p.exerciseId, "up")}>
                <ArrowUp size={14} />
              </button>
              <button className="btn-icon h-8 w-8" aria-label="Descendre" disabled={idx === plan.length - 1} onClick={() => move(p.exerciseId, "down")}>
                <ArrowDown size={14} />
              </button>
              {idx < plan.length - 1 && p.done.length < p.targetSets && (
                <button className="chip py-1 text-[11px]" onClick={() => move(p.exerciseId, "end")} title="Machine prise ? À faire plus tard">
                  <ChevronsDown size={12} /> Plus tard
                </button>
              )}
              <span className="flex-1" />
              {p.done.length === 0 && (
                <button className="btn-icon h-8 w-8 text-muted" aria-label="Retirer de la séance" onClick={() => hideExerciseInWorkout(workoutId, p.exerciseId)}>
                  <X size={14} />
                </button>
              )}
            </div>
            <button className="flex w-full items-start justify-between gap-2 text-left" onClick={() => (select(p), scrollToPanel())}>
              <div className="min-w-0">
                <h3 className="truncate font-semibold">{p.name}</h3>
                <p className="text-xs text-muted">
                  {p.done.length}/{p.targetSets} séries · {p.repsMin}-{p.repsMax} reps
                </p>
              </div>
              <AdviceBadge advice={p.advice} />
            </button>
            {p.last && (
              <p className="text-xs text-muted">
                Dernière fois ({formatDayShort(p.last.date)}) : {p.last.sets.map((s) => `${s.weightKg}×${s.reps}`).join(" · ")}
              </p>
            )}
            <p className="text-xs text-muted">{p.advice.message}</p>
            <SetTable
              key={p.exerciseId}
              p={p}
              workoutId={workoutId}
              onLogged={(isPR, label) => {
                setRestLeft(REST);
                if (isPR) setToast(`🏆 Nouveau record sur ${p.name} : ${label} !`);
              }}
            />
          </section>
        );
      })}

      {picker ? (
        <ExercisePicker
          exclude={plan.map((p) => p.name)}
          onClose={() => setPicker(false)}
          onPick={async (name) => {
            await addExerciseToWorkout(workoutId, name, order);
            setPicker(false);
            setExercise(name);
            scrollToPanel();
          }}
        />
      ) : (
        <button className="btn-ghost w-full" onClick={() => setPicker(true)}>
          <Plus size={16} /> Ajouter un exercice
        </button>
      )}
      {hasTemplate && plan.length > 1 && (
        <button
          className={`w-full text-xs ${savedTpl ? "text-ok" : "text-accent"}`}
          onClick={async () => setSavedTpl(await saveOrderToTemplate(workoutId, order))}
        >
          <Save size={12} className="mr-1 inline" />
          {savedTpl ? "Ordre enregistré dans ta séance type" : "Garder cet ordre et ces exercices pour la prochaine fois"}
        </button>
      )}

      <section className="card space-y-2">
        <p className="text-sm font-semibold">Notes de séance</p>
        <textarea className="input min-h-20" value={wNotes} onChange={(e) => setWNotes(e.target.value)} placeholder="Forme du jour, sommeil, douleurs…" />
        <button className="btn-ghost w-full" onClick={() => start(() => updateWorkoutNotes(workoutId, wNotes))}>
          Enregistrer les notes
        </button>
      </section>
    </div>
  );
}

const num = (t: string) => {
  const v = parseFloat(t.replace(",", "."));
  return Number.isFinite(v) ? v : 0;
};
const fmt = (v: number) => String(v).replace(".", ",");

/**
 * Tableau des séries d'un exercice : une ligne par série prévue (charge et reps propres à chaque série,
 * pré-remplies avec la même série de la dernière fois), ✓ pour valider, séries faites modifiables.
 */
function SetTable({ p, workoutId, onLogged }: { p: PlanItem; workoutId: number; onLogged: (isPR: boolean, label: string) => void }) {
  const prefill = (n: number) => {
    const prev = p.last?.sets[n] ?? p.last?.sets.at(-1) ?? p.done.at(-1) ?? p.advice.suggestion ?? { weightKg: 0, reps: p.repsMin };
    return { w: fmt(prev.weightKg), r: String(prev.reps) };
  };
  const [rows, setRows] = useState(() => Array.from({ length: Math.max(0, p.targetSets - p.done.length) }, (_, k) => prefill(p.done.length + k)));
  const [editing, setEditing] = useState<{ id: number; w: string; r: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // Série notée ailleurs (panneau du haut) : on retire une ligne prévue ; nos propres validations la retirent déjà.
  const seenDone = useRef(p.done.length);
  const selfLogged = useRef(0);
  useEffect(() => {
    const added = p.done.length - seenDone.current;
    seenDone.current = p.done.length;
    if (added <= 0) return;
    const external = Math.max(0, added - selfLogged.current);
    selfLogged.current = Math.max(0, selfLogged.current - added);
    if (external) setRows((list) => list.slice(external));
  }, [p.done.length]);

  async function validate(k: number) {
    const row = rows[k];
    if (num(row.r) <= 0 || busy) return;
    setBusy(true);
    selfLogged.current += 1;
    const res = await addSet({ workoutId, exerciseName: p.name, weightKg: num(row.w), reps: num(row.r), rpe: null, note: null });
    setBusy(false);
    // La ligne validée disparaît ; la suivante garde la charge saisie si elle était identique au départ.
    setRows((list) => list.filter((_, i) => i !== k));
    onLogged(res.isPR, `${fmt(num(row.w))} kg × ${num(row.r)}`);
  }

  const cell = "w-full rounded-lg border border-line bg-surface px-1 py-1.5 text-center text-sm font-semibold tabular-nums outline-none focus:border-accent";
  const set = (k: number, patch: Partial<{ w: string; r: string }>) => setRows((list) => list.map((x, i) => (i === k ? { ...x, ...patch } : x)));

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-[1.5rem_1fr_1fr_2.25rem_1.75rem] items-center gap-1.5 px-1 text-[10px] uppercase text-muted">
        <span>#</span>
        <span className="text-center">kg</span>
        <span className="text-center">reps</span>
        <span />
        <span />
      </div>
      {p.done.map((s, i) =>
        editing?.id === s.id ? (
          <div key={s.id} className="grid grid-cols-[1.5rem_1fr_1fr_2.25rem_1.75rem] items-center gap-1.5 rounded-lg bg-surface-2 px-1 py-1">
            <span className="text-xs text-muted">{i + 1}</span>
            <input className={cell} inputMode="text" value={editing.w} onChange={(e) => setEditing({ ...editing, w: e.target.value.replace(/[^0-9.,]/g, "") })} />
            <input className={cell} inputMode="text" value={editing.r} onChange={(e) => setEditing({ ...editing, r: e.target.value.replace(/[^0-9]/g, "") })} />
            <button
              className="flex h-8 w-9 items-center justify-center rounded-lg bg-accent text-accent-ink"
              aria-label="Enregistrer la correction"
              onClick={async () => {
                await updateSet(s.id, num(editing.w), num(editing.r));
                setEditing(null);
              }}
            >
              <Check size={15} />
            </button>
            <button className="text-muted" aria-label="Annuler" onClick={() => setEditing(null)}>
              <X size={14} />
            </button>
          </div>
        ) : (
          <div key={s.id} className="grid grid-cols-[1.5rem_1fr_1fr_2.25rem_1.75rem] items-center gap-1.5 rounded-lg bg-ok/10 px-1 py-1.5 text-sm">
            <span className="text-xs text-muted">{i + 1}</span>
            <button className="text-center font-semibold tabular-nums" onClick={() => setEditing({ id: s.id, w: fmt(s.weightKg), r: String(s.reps) })}>
              {fmt(s.weightKg)}
            </button>
            <button className="text-center font-semibold tabular-nums" onClick={() => setEditing({ id: s.id, w: fmt(s.weightKg), r: String(s.reps) })}>
              {s.reps}
              {s.isPR && <Trophy size={12} className="ml-1 inline text-carbs" />}
            </button>
            <button className="flex items-center justify-center text-muted" aria-label="Modifier la série" onClick={() => setEditing({ id: s.id, w: fmt(s.weightKg), r: String(s.reps) })}>
              <Pencil size={13} />
            </button>
            <button className="text-muted active:text-danger" aria-label="Supprimer la série" onClick={() => deleteSet(s.id)}>
              <Trash2 size={13} />
            </button>
          </div>
        ),
      )}
      {rows.map((row, k) => (
        <div key={`todo-${k}`} className="grid grid-cols-[1.5rem_1fr_1fr_2.25rem_1.75rem] items-center gap-1.5 px-1 py-0.5">
          <span className="text-xs text-muted">{p.done.length + k + 1}</span>
          <input className={cell} inputMode="text" autoComplete="off" aria-label={`Charge série ${p.done.length + k + 1}`} value={row.w} onChange={(e) => set(k, { w: e.target.value.replace(/[^0-9.,]/g, "") })} />
          <input className={cell} inputMode="text" autoComplete="off" aria-label={`Reps série ${p.done.length + k + 1}`} value={row.r} onChange={(e) => set(k, { r: e.target.value.replace(/[^0-9]/g, "") })} />
          <button
            className="flex h-8 w-9 items-center justify-center rounded-lg border border-accent/60 text-accent active:bg-accent active:text-accent-ink"
            aria-label={`Valider la série ${p.done.length + k + 1}`}
            disabled={busy}
            onClick={() => validate(k)}
          >
            <Check size={15} />
          </button>
          <button className="text-muted" aria-label="Retirer cette ligne" onClick={() => setRows((list) => list.filter((_, i) => i !== k))}>
            <X size={13} />
          </button>
        </div>
      ))}
      <button
        className="w-full rounded-lg py-1.5 text-xs text-accent"
        onClick={() => setRows((list) => [...list, list.at(-1) ?? (p.done.at(-1) ? { w: fmt(p.done.at(-1)!.weightKg), r: String(p.done.at(-1)!.reps) } : prefill(p.done.length))])}
      >
        + Série
      </button>
    </div>
  );
}

/** Champ numérique avec le clavier normal (texte) : accepte « 62,5 » comme « 62.5 ». */
function Stepper({ label, value, onChange, step, decimals }: { label: string; value: number; onChange: (v: number) => void; step: number; decimals?: boolean }) {
  const [text, setText] = useState(String(value).replace(".", ","));
  useEffect(() => {
    // Valeur changée par les boutons ou la suggestion : on met à jour le texte (sauf saisie en cours équivalente).
    const parsed = parseFloat(text.replace(",", "."));
    if (parsed !== value) setText(String(value).replace(".", ","));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-1">
        <button className="btn-icon h-11 w-11 shrink-0" onClick={() => onChange(Math.max(0, +(value - step).toFixed(2)))} aria-label="Moins">
          <Minus size={16} />
        </button>
        <input
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          className="input h-11 px-1 text-center text-lg font-bold tabular-nums"
          value={text}
          onChange={(e) => {
            const t = e.target.value.replace(/[^0-9.,]/g, "");
            setText(t);
            const v = parseFloat(t.replace(",", "."));
            onChange(Number.isFinite(v) ? (decimals ? v : Math.round(v)) : 0);
          }}
        />
        <button className="btn-icon h-11 w-11 shrink-0" onClick={() => onChange(+(value + step).toFixed(2))} aria-label="Plus">
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

/** Choix d'un exercice dans la bibliothèque (recherche + groupes musculaires) ou saisie libre. */
function ExercisePicker({ exclude, onPick, onClose }: { exclude: string[]; onPick: (name: string) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const words = norm(q).split(/\s+/).filter(Boolean);
  const list = EXERCISES.filter((e) => !exclude.includes(e.name))
    .filter((e) => !group || e.group === group)
    .filter((e) => words.every((w) => norm(`${e.name} ${e.group} ${e.equipment}`).includes(w)))
    .slice(0, 60);
  return (
    <section className="card space-y-2 border-accent/50">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Ajouter un exercice</p>
        <button className="btn-icon h-8 w-8" onClick={onClose} aria-label="Fermer">
          <X size={14} />
        </button>
      </div>
      <div className="relative">
        <Search size={14} className="absolute left-3 top-3.5 text-muted" />
        <input className="input pl-8" placeholder="Rechercher (développé, poulie, fessiers…)" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="flex gap-1 overflow-x-auto pb-1">
        {GROUPS.map((g) => (
          <button key={g} onClick={() => setGroup(group === g ? null : g)} className={`chip shrink-0 ${group === g ? "border-accent text-accent" : ""}`}>
            {g}
          </button>
        ))}
      </div>
      <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
        {list.map((e) => (
          <li key={e.name}>
            <button className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm active:bg-surface-2" onClick={() => onPick(e.name)}>
              <span>{e.name}</span>
              <span className="shrink-0 text-[10px] text-muted">
                {e.group} · {e.equipment}
              </span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="p-3 text-xs text-muted">Aucun exercice trouvé.</li>}
      </ul>
      {q.trim() && (
        <button className="btn-ghost w-full py-2 text-xs" onClick={() => onPick(q.trim())}>
          <Plus size={14} /> Ajouter « {q.trim()} » (exercice perso)
        </button>
      )}
    </section>
  );
}

function AdviceBadge({ advice }: { advice: OverloadAdvice }) {
  if (advice.status === "progression")
    return (
      <span className="chip shrink-0 border-ok/40 text-ok">
        <TrendingUp size={12} /> progrès
      </span>
    );
  if (advice.status === "regression")
    return (
      <span className="chip shrink-0 border-danger/40 text-danger">
        <TrendingDown size={12} /> baisse
      </span>
    );
  if (advice.status === "stagnation")
    return (
      <span className="chip shrink-0 border-warn/40 text-warn">
        <Minus size={12} /> stable
      </span>
    );
  return <span className="chip shrink-0">nouveau</span>;
}
