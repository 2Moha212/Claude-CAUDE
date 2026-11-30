"use client";

import { useState } from "react";
import { Droplets, Plus, Settings2, Trash2, Undo2 } from "lucide-react";
import { getProfile } from "@/lib/data";
import { useData } from "@/lib/useData";
import { addDays, formatDayShort, toDayString } from "@/lib/dates";
import { addWater, deleteWater, expectedNow, fmtL, QUICK, setWaterGoal, undoLastWater, waterForDay, waterGoal, waterHistory } from "@/lib/water";

const BLUE = "#38bdf8";

/** Suivi de l'eau : jauge, ajout rapide (verre, bouteille, gourde), rythme conseillé, historique 7 jours. */
export default function WaterCard({ date, compact = false }: { date?: string; compact?: boolean }) {
  const data = useData(async () => {
    const day = date ?? toDayString();
    const [profile, today, hist] = await Promise.all([getProfile(), waterForDay(day), waterHistory(Array.from({ length: 7 }, (_, i) => addDays(day, i - 6)))]);
    return { day, profile, ...today, hist };
  }, [date]);
  const [custom, setCustom] = useState("");
  const [showList, setShowList] = useState(false);
  const [editGoal, setEditGoal] = useState(false);
  if (!data) return null;

  const { day, profile, logs, total, hist } = data;
  const goal = waterGoal(profile);
  const pct = Math.min(100, (total / goal) * 100);
  const isToday = day === toDayString();
  const expected = isToday ? expectedNow(goal) : goal;
  const late = isToday && total < expected - 300;
  const glasses = Math.round(goal / 250);
  const filled = Math.floor(total / 250);

  if (compact)
    return (
      <div className="card mt-3 flex items-center gap-3 py-3" style={{ background: `${BLUE}14`, borderColor: `${BLUE}44` }}>
        <Droplets size={20} style={{ color: BLUE }} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <b>{fmtL(total)}</b> <span className="text-muted">/ {fmtL(goal)} d&apos;eau</span>
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: BLUE }} />
          </div>
          {late && <p className="mt-1 text-[11px] text-warn">Un peu en retard : vise {fmtL(expected)} à cette heure-ci.</p>}
        </div>
        <button className="btn-icon h-10 w-auto shrink-0 px-3 text-xs font-semibold" style={{ color: BLUE }} onClick={() => addWater(250)} aria-label="Ajouter un verre d'eau">
          +250 ml
        </button>
      </div>
    );

  return (
    <section className="card space-y-3" style={{ background: `${BLUE}10`, borderColor: `${BLUE}44` }}>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Droplets size={16} style={{ color: BLUE }} /> Eau
        </p>
        <div className="flex items-center gap-1">
          {logs.length > 0 && (
            <button className="btn-icon h-8 w-8" aria-label="Annuler le dernier ajout" onClick={() => undoLastWater(day)}>
              <Undo2 size={14} />
            </button>
          )}
          <button className="btn-icon h-8 w-8" aria-label="Objectif" onClick={() => setEditGoal(!editGoal)}>
            <Settings2 size={14} />
          </button>
        </div>
      </div>

      <div>
        <p className="text-2xl font-bold tabular-nums">
          {fmtL(total)} <span className="text-sm font-normal text-muted">/ {fmtL(goal)}</span>
        </p>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: BLUE }} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1" aria-hidden>
          {Array.from({ length: glasses }, (_, i) => (
            <span key={i} className={`text-base ${i < filled ? "" : "opacity-25 grayscale"}`}>
              💧
            </span>
          ))}
        </div>
        <p className={`mt-1 text-xs ${late ? "text-warn" : total >= goal ? "text-ok" : "text-muted"}`}>
          {total >= goal
            ? "Objectif atteint 👌"
            : isToday
              ? late
                ? `En retard : tu devrais être à ${fmtL(expected)} vers cette heure. Bois un grand verre maintenant.`
                : `Encore ${fmtL(goal - total)} d'ici ce soir (≈ ${Math.ceil((goal - total) / 250)} verres).`
              : `Il manquait ${fmtL(goal - total)} ce jour-là.`}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {QUICK.map((q) => (
          <button key={q.ml} className="btn-ghost flex-col gap-0.5 py-2" onClick={() => addWater(q.ml, day)}>
            <span className="text-lg leading-none">{q.icon}</span>
            <span className="text-xs">
              {q.label} · {q.ml} ml
            </span>
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          addWater(Number(custom), day);
          setCustom("");
        }}
      >
        <input className="input py-2" type="number" inputMode="numeric" placeholder="Autre quantité (ml)" value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button className="btn-ghost shrink-0 px-3" aria-label="Ajouter" disabled={!Number(custom)}>
          <Plus size={16} />
        </button>
      </form>

      {editGoal && (
        <form
          className="space-y-1.5 rounded-xl bg-surface-2 p-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Number(new FormData(e.currentTarget).get("goal"));
            setWaterGoal(v || null);
            setEditGoal(false);
          }}
        >
          <label className="label">Objectif quotidien (ml) — vide = calcul auto ({Math.round(profile.weightKg * 35 + 625)} ml : 35 ml/kg + sport)</label>
          <div className="flex gap-2">
            <input name="goal" className="input py-2" type="number" step="50" defaultValue={profile.waterGoalMl ?? ""} placeholder={`${waterGoal({ ...profile, waterGoalMl: null })}`} />
            <button className="btn-primary shrink-0">OK</button>
          </div>
        </form>
      )}

      <div className="flex h-14 items-end gap-1.5" aria-label="Eau sur 7 jours">
        {hist.map(({ d, total: t }) => (
          <div key={d} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <div className="w-full rounded-t" style={{ height: `${Math.max(4, Math.min(100, (t / goal) * 100)) * 0.8}%`, background: t >= goal ? BLUE : `${BLUE}66` }} title={`${d} : ${fmtL(t)}`} />
            <span className="text-[8px] text-muted">{d === day ? "auj." : formatDayShort(d).split(" ")[0]}</span>
          </div>
        ))}
      </div>

      {logs.length > 0 && (
        <div>
          <button className="text-xs text-muted" onClick={() => setShowList(!showList)}>
            {showList ? "Masquer" : "Voir"} le détail ({logs.length})
          </button>
          {showList && (
            <ul className="mt-1 divide-y divide-line rounded-xl bg-surface">
              {logs.map((w) => (
                <li key={w.id} className="flex items-center justify-between px-3 py-1.5 text-xs">
                  <span className="text-muted">{w.time}</span>
                  <span className="tabular-nums">{w.ml} ml</span>
                  <button className="p-1 text-muted" aria-label="Supprimer" onClick={() => deleteWater(w.id)}>
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
