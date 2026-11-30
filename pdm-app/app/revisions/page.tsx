"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, Coffee, Pause, Play, Square, Trash2 } from "lucide-react";
import { Empty, Loading, PageHeader } from "@/components/ui";
import { useData } from "@/lib/useData";
import { daysBetween, formatDayShort, toDayString } from "@/lib/dates";
import { deleteStudy, getPomodoro, logStudy, setPomodoro, startFocus, startPause, studyOverview, type Pomodoro } from "@/lib/study";
import { BASE } from "@/lib/basePath";

const TARGET_MIN = 6 * 60; // ~6 h de révisions par partiel

export default function RevisionsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Revisions />
    </Suspense>
  );
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const hmin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}` : `${m} min`);

function notifyEnd(title: string, body: string) {
  navigator.vibrate?.([300, 150, 300]);
  try {
    if ("Notification" in window && Notification.permission === "granted")
      navigator.serviceWorker?.getRegistration?.(`${BASE}/`).then((r) => r?.showNotification(title, { body, tag: "pomodoro", icon: `${BASE}/icons/icon-192.png` }));
  } catch {
    /* rien */
  }
}

function Revisions() {
  const initial = useSearchParams().get("subject");
  const data = useData(studyOverview, []);
  const [subject, setSubject] = useState<string>("");
  const [focusMin, setFocusMin] = useState(25);
  const [pomo, setPomo] = useState<Pomodoro | null>(null);
  const [now, setNow] = useState(Date.now());
  const [ask, setAsk] = useState<{ subject: string; minutes: number } | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    const up = () => setPomo(getPomodoro());
    up();
    window.addEventListener("pdm-pomodoro", up);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener("pdm-pomodoro", up);
      clearInterval(t);
    };
  }, []);

  useEffect(() => {
    if (!data || subject) return;
    setSubject(initial && data.subjects.some((s) => s.title === initial) ? initial : initial ?? data.subjects[0]?.title ?? "Autre");
  }, [data, initial, subject]);

  // Fin de phase : focus → demande ce qui a été révisé + pause ; pause → fin.
  useEffect(() => {
    if (!pomo || now < pomo.endsAt) return;
    if (pomo.phase === "focus") {
      notifyEnd("⏰ Pause !", `${pomo.focusMin} min de ${pomo.subject} : bravo. Note ce que tu as vu.`);
      setAsk({ subject: pomo.subject, minutes: pomo.focusMin });
      startPause(pomo, pomo.focusMin >= 50 ? 10 : 5);
    } else {
      notifyEnd("📖 On reprend", `Fin de la pause, prochain bloc de ${pomo.subject}.`);
      setPomodoro(null);
    }
  }, [now, pomo]);

  if (!data) return <Loading />;
  const subjects = [...data.subjects.map((s) => s.title), ...(subject && !data.subjects.some((s) => s.title === subject) ? [subject] : []), ...(data.subjects.some((s) => s.title === "Autre") ? [] : ["Autre"])];
  const left = pomo ? pomo.endsAt - now : 0;
  const total = pomo ? pomo.endsAt - pomo.startedAt : 1;
  const today = toDayString();

  const stop = () => {
    if (pomo?.phase === "focus") {
      const min = Math.round((now - pomo.startedAt) / 60_000);
      if (min >= 5) setAsk({ subject: pomo.subject, minutes: min });
    }
    setPomodoro(null);
  };

  return (
    <>
      <PageHeader title="Révisions" subtitle={`Aujourd'hui : ${hmin(data.todayMin)} révisé${data.todayMin ? "es" : ""}`} />

      {ask && (
        <section className="card mb-3 space-y-2 border-accent/50">
          <p className="font-semibold">
            ✅ {ask.minutes} min de {ask.subject}. Qu&apos;as-tu révisé ?
          </p>
          <input className="input" placeholder="ex. chapitre 3, exercices TVA…" value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          <button
            className="btn-primary w-full"
            onClick={async () => {
              await logStudy(ask.subject, ask.minutes, note);
              setAsk(null);
              setNote("");
            }}
          >
            Enregistrer
          </button>
        </section>
      )}

      <section className={`card space-y-4 text-center ${pomo?.phase === "focus" ? "border-accent/60" : pomo ? "border-carbs/60" : ""}`}>
        {pomo ? (
          <>
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold">
              {pomo.phase === "focus" ? <BookOpen size={16} className="text-accent" /> : <Coffee size={16} className="text-carbs" />}
              {pomo.phase === "focus" ? pomo.subject : "Pause — lève-toi, bois de l'eau"}
            </p>
            <div className="relative mx-auto h-48 w-48">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" className="text-surface-2" strokeWidth="6" />
                <circle cx="50" cy="50" r="45" fill="none" stroke={pomo.phase === "focus" ? "#a3e635" : "#fbbf24"} strokeWidth="6" strokeLinecap="round" strokeDasharray={283} strokeDashoffset={283 * (1 - left / total)} />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-4xl font-bold tabular-nums">{mmss(left)}</span>
            </div>
            <div className="flex gap-2">
              {pomo.phase === "pause" && (
                <button className="btn-primary flex-1" onClick={() => startFocus(pomo.subject, pomo.focusMin)}>
                  <Play size={16} /> Reprendre maintenant
                </button>
              )}
              <button className="btn-ghost flex-1" onClick={stop}>
                {pomo.phase === "focus" ? <Square size={16} /> : <Pause size={16} />} {pomo.phase === "focus" ? "J'arrête" : "Fin des révisions"}
              </button>
            </div>
          </>
        ) : (
          <>
            <label className="block text-left">
              <span className="label">Matière</span>
              <select className="input mt-1" value={subject} onChange={(e) => setSubject(e.target.value)}>
                {subjects.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[25, 50].map((m) => (
                <button key={m} className={`chip justify-center py-2 ${focusMin === m ? "border-accent text-accent" : ""}`} onClick={() => setFocusMin(m)}>
                  {m} min + {m === 25 ? 5 : 10} min pause
                </button>
              ))}
            </div>
            <button
              className="btn-primary w-full py-3 text-base"
              onClick={() => {
                if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => null);
                startFocus(subject || "Autre", focusMin);
              }}
            >
              <Play size={18} /> Démarrer
            </button>
            <p className="text-[11px] text-muted">Téléphone retourné, notifications coupées. Le minuteur continue même si tu changes d&apos;onglet.</p>
          </>
        )}
      </section>

      <h2 className="section-title">Avant les partiels</h2>
      {data.subjects.length === 0 ? (
        <Empty>Aucun examen à venir dans ton planning.</Empty>
      ) : (
        <ul className="card divide-y divide-line py-1">
          {data.subjects.map((s) => {
            const d = daysBetween(today, s.date);
            const pct = Math.min(100, (s.minutes / TARGET_MIN) * 100);
            return (
              <li key={s.title} className="py-2.5">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate font-medium">{s.title}</span>
                  <span className={`shrink-0 text-xs ${d <= 3 ? "font-semibold text-danger" : "text-muted"}`}>{d === 0 ? "aujourd'hui" : d === 1 ? "demain" : `J-${d}`}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div className={`h-full rounded-full ${pct >= 100 ? "bg-accent" : d <= 3 && pct < 50 ? "bg-danger" : "bg-carbs"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-16 shrink-0 text-right text-[11px] tabular-nums text-muted">{hmin(s.minutes)} / 6 h</span>
                </div>
                {s.lastNote && <p className="mt-0.5 truncate text-[11px] text-muted">Dernier : {s.lastNote}</p>}
              </li>
            );
          })}
        </ul>
      )}

      {data.logs.length > 0 && (
        <>
          <h2 className="section-title">Historique</h2>
          <ul className="card divide-y divide-line py-1 text-sm">
            {data.logs.slice(0, 15).map((l) => (
              <li key={l.id} className="flex items-center gap-2 py-2">
                <span className="w-12 shrink-0 text-xs text-muted">{formatDayShort(l.date)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{l.subject}</span>
                  {l.note && <span className="block truncate text-xs text-muted">{l.note}</span>}
                </span>
                <span className="shrink-0 tabular-nums text-xs">{l.minutes} min</span>
                <button className="p-1 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteStudy(l.id)}>
                  <Trash2 size={12} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
