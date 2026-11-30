"use client";

import { useState } from "react";
import { Moon, Pencil, Sun, Trash2 } from "lucide-react";
import { Empty, Loading } from "./ui";
import NapCard from "./NapCard";
import { all } from "@/lib/idb";
import { getProfile } from "@/lib/data";
import { useData } from "@/lib/useData";
import { addDays, formatDayShort, toDayString } from "@/lib/dates";
import type { SleepLog } from "@/lib/types";
import { adviceForTomorrow, deleteSleep, durationMin, endSleep, fmtDuration, pendingEstimate, saveSleep, setSleepSettings, sleepStartedAt, startSleep, stats } from "@/lib/sleep";

const QUALITY = ["😫", "😕", "😐", "🙂", "😴"];

export default function SleepSection() {
  const data = useData(async () => {
    const [profile, logs] = await Promise.all([getProfile(), all("sleep")]);
    return { profile, logs: logs.sort((a, b) => b.date.localeCompare(a.date)), advice: await adviceForTomorrow(profile), started: sleepStartedAt(), pending: pendingEstimate() };
  }, []);
  const [editing, setEditing] = useState<Partial<SleepLog> | null>(null);
  if (!data) return <Loading />;
  const { profile, logs, advice, started } = data;
  const target = profile.sleepTargetH ?? 8;
  const s = stats(logs, target);
  const today = toDayString();
  const nightLogs = logs.filter((l) => l.kind !== "sieste");
  const nights = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map((d) => ({ d, log: nightLogs.find((l) => l.date === d) }));
  const maxMin = Math.max(target * 60 + 60, ...nightLogs.slice(0, 14).map(durationMin));
  const naps7 = logs.filter((l) => l.kind === "sieste" && l.date >= addDays(today, -6));

  return (
    <div className="space-y-3 pt-2">
      <div className="grid grid-cols-2 gap-3">
        {started ? (
          <button className="btn-primary col-span-2 py-3" onClick={() => endSleep()}>
            <Sun size={18} /> Je suis réveillé (nuit depuis {started.slice(11)})
          </button>
        ) : (
          <button className="btn-ghost col-span-2 py-3" onClick={startSleep}>
            <Moon size={18} /> Je vais dormir
          </button>
        )}
      </div>

      <NapCard />

      <section className="card grid grid-cols-3 gap-2 text-center text-xs">
        <Stat label="Moyenne 7 nuits" value={s.nights ? fmtDuration(Math.round(s.avg)) : "—"} warn={s.nights > 0 && s.avg < (target - 1) * 60} />
        <Stat label="Dette (7 j)" value={s.nights ? fmtDuration(Math.round(s.debt)) : "—"} warn={s.debt > 5 * 60} />
        <Stat label="Coucher / réveil" value={s.avgBed ? `${s.avgBed} · ${s.avgWake}` : "—"} />
      </section>

      <section className="card space-y-2">
        <p className="text-sm font-semibold">14 dernières nuits</p>
        <div className="relative flex h-28 items-end gap-1">
          <div className="absolute inset-x-0 border-t border-dashed border-[#818cf8]/60" style={{ bottom: `${((target * 60) / maxMin) * 100}%` }} />
          {nights.map(({ d, log }) => {
            const m = log ? durationMin(log) : 0;
            return (
              <div key={d} className="flex flex-1 flex-col items-center justify-end gap-1" style={{ height: "100%" }}>
                <div
                  className="w-full rounded-t"
                  style={{ height: `${(m / maxMin) * 100}%`, background: m === 0 ? "transparent" : m < (target - 1) * 60 ? "#fb923c" : "#818cf8" }}
                  title={log ? `${d} : ${fmtDuration(m)}` : d}
                />
                <span className="text-[8px] text-muted">{d.slice(8)}</span>
              </div>
            );
          })}
        </div>
        <p className="text-[10px] text-muted">Pointillés : objectif de {target} h. Orange : nuit trop courte (moins de {target - 1} h).</p>
        {naps7.length > 0 && (
          <p className="text-[11px] text-[#c4b5fd]">
            💤 {naps7.length} sieste{naps7.length > 1 ? "s" : ""} cette semaine ({fmtDuration(naps7.reduce((a, l) => a + durationMin(l), 0))}) : elles compensent en partie les nuits courtes.
          </p>
        )}
      </section>

      <p className="rounded-xl bg-[#818cf8]/10 p-3 text-xs text-[#c7d2fe]">
        {advice.firstEvent ? `Demain : ${advice.firstEvent.title} à ${advice.firstEvent.time}. ` : ""}Réveil conseillé <b>{advice.wake}</b>, coucher vers <b>{advice.bed}</b>. Pour la prise de
        muscle, vise 7 h 30 à 9 h : c&apos;est pendant le sommeil que la récupération et l&apos;hormone de croissance font leur travail.
      </p>

      <section className="card space-y-2">
        <p className="text-sm font-semibold">Réglages</p>
        <div className="grid grid-cols-3 gap-2">
          <label>
            <span className="label">Objectif (h)</span>
            <input className="input px-2" type="number" step="0.5" min={5} max={11} defaultValue={target} onBlur={(e) => setSleepSettings({ sleepTargetH: Number(e.target.value) || 8 })} />
          </label>
          <label>
            <span className="label">Alarme semaine</span>
            <input className="input px-1" type="time" defaultValue={profile.alarmWeek ?? ""} onBlur={(e) => setSleepSettings({ alarmWeek: e.target.value || null })} />
          </label>
          <label>
            <span className="label">Alarme week-end</span>
            <input className="input px-1" type="time" defaultValue={profile.alarmWeekend ?? ""} onBlur={(e) => setSleepSettings({ alarmWeekend: e.target.value || null })} />
          </label>
        </div>
        <p className="text-[11px] text-muted">
          Mets les mêmes heures que les alarmes de ton iPhone : elles servent d&apos;heure de réveil quand l&apos;app estime ta nuit (iOS ne laisse aucune app lire les alarmes).
        </p>
      </section>

      <div className="flex items-center justify-between">
        <h2 className="section-title">Mes nuits</h2>
        <div className="flex gap-3">
          <button className="text-xs text-accent" onClick={() => setEditing({ bedAt: `${addDays(today, -1)}T23:30`, wakeAt: `${today}T07:30`, quality: null })}>
            + Nuit
          </button>
          <button className="text-xs text-[#c4b5fd]" onClick={() => setEditing({ bedAt: `${today}T13:30`, wakeAt: `${today}T13:55`, quality: null, kind: "sieste" })}>
            + Sieste
          </button>
        </div>
      </div>
      {editing && <SleepForm value={editing} onClose={() => setEditing(null)} />}
      {logs.length === 0 ? (
        <Empty>Aucune nuit enregistrée. Utilise « Je vais dormir » ce soir, ou laisse l&apos;app estimer ta nuit demain matin.</Empty>
      ) : (
        <ul className="card divide-y divide-line p-0">
          {logs.slice(0, 30).map((l) => (
            <li key={l.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <span className="w-14 text-xs text-muted">
                {formatDayShort(l.date)}
                {l.kind === "sieste" && <span className="block text-[10px] text-[#c4b5fd]">💤 sieste</span>}
              </span>
              <span className="flex-1">
                <b className={l.kind !== "sieste" && durationMin(l) < (target - 1) * 60 ? "text-warn" : ""}>{fmtDuration(durationMin(l))}</b>
                <span className="text-xs text-muted">
                  {" "}
                  {l.bedAt.slice(11)} → {l.wakeAt.slice(11)} · {l.source}
                </span>
              </span>
              {l.quality && <span>{QUALITY[l.quality - 1]}</span>}
              <button className="p-1 text-muted" aria-label="Modifier" onClick={() => setEditing(l)}>
                <Pencil size={13} />
              </button>
              <button className="p-1 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteSleep(l.id)}>
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-surface-2 p-2">
      <p className={`text-sm font-bold tabular-nums ${warn ? "text-warn" : ""}`}>{value}</p>
      <p className="text-[10px] text-muted">{label}</p>
    </div>
  );
}

function SleepForm({ value, onClose }: { value: Partial<SleepLog>; onClose: () => void }) {
  const [v, setV] = useState(value);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="card space-y-2 border-[#818cf8]/50"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!v.bedAt || !v.wakeAt) return;
        const id = await saveSleep({ id: v.id, bedAt: v.bedAt, wakeAt: v.wakeAt, quality: v.quality ?? null, source: v.source === "bouton" || v.source === "estimé" ? v.source : "manuel", note: v.note ?? null, kind: v.kind });
        if (!id) setErr(v.kind === "sieste" ? "Durée de sieste invalide (5 min à 4 h)." : "Durée invalide (entre 30 min et 16 h).");
        else onClose();
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <label>
          <span className="label">{v.kind === "sieste" ? "Début de la sieste" : "Coucher"}</span>
          <input className="input px-1.5 text-sm" type="datetime-local" value={v.bedAt} onChange={(e) => setV({ ...v, bedAt: e.target.value })} />
        </label>
        <label>
          <span className="label">{v.kind === "sieste" ? "Fin" : "Réveil"}</span>
          <input className="input px-1.5 text-sm" type="datetime-local" value={v.wakeAt} onChange={(e) => setV({ ...v, wakeAt: e.target.value })} />
        </label>
      </div>
      <div className="flex gap-1">
        {QUALITY.map((q, i) => (
          <button type="button" key={q} onClick={() => setV({ ...v, quality: i + 1 })} className={`chip flex-1 justify-center text-base ${v.quality === i + 1 ? "border-accent" : ""}`}>
            {q}
          </button>
        ))}
      </div>
      {err && <p className="text-xs text-danger">{err}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost" onClick={onClose}>
          Annuler
        </button>
        <button className="btn-primary">Enregistrer</button>
      </div>
    </form>
  );
}
