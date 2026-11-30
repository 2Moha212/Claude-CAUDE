"use client";

import { useState } from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import { all, update } from "@/lib/idb";
import { getProfile } from "@/lib/data";
import { useData } from "@/lib/useData";
import { toDayString } from "@/lib/dates";
import { adviceForTomorrow, dismissEstimate, durationMin, endSleep, fmtDuration, pendingEstimate, saveSleep, sleepStartedAt, startSleep } from "@/lib/sleep";

const QUALITY = ["😫", "😕", "😐", "🙂", "😴"];

/** Carte Sommeil de l'accueil : boutons dormir/réveillé, nuit estimée à valider, dernière nuit et conseil pour ce soir. */
export default function SleepCard() {
  const data = useData(async () => {
    const [profile, logs] = await Promise.all([getProfile(), all("sleep")]);
    const sorted = logs.filter((l) => l.kind !== "sieste").sort((a, b) => b.date.localeCompare(a.date));
    return { profile, last: sorted[0] ?? null, advice: await adviceForTomorrow(profile), started: sleepStartedAt(), pending: pendingEstimate() };
  }, []);
  const [busy, setBusy] = useState(false);
  if (!data) return null;
  const { profile, last, advice, started, pending } = data;
  const target = profile.sleepTargetH ?? 8;
  const lastIsToday = last?.date === toDayString();
  const h = new Date().getHours();

  return (
    <section className="card mt-3 space-y-2.5" style={{ background: "#818cf81a", borderColor: "#818cf855" }}>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#a5b4fc]">
          <Moon size={14} /> Sommeil
        </p>
        <Link href="/sport/?tab=sommeil" className="text-xs text-muted">
          Détails →
        </Link>
      </div>

      {started ? (
        <>
          <p className="text-sm">
            🌙 Nuit commencée à <b>{started.slice(11)}</b>. Bonne nuit !
          </p>
          <button className="btn-primary w-full" disabled={busy} onClick={async () => (setBusy(true), await endSleep(), setBusy(false))}>
            <Sun size={16} /> Je suis réveillé
          </button>
        </>
      ) : pending ? (
        <>
          <p className="text-sm">
            Tu as dormi de <b>{pending.bedAt.slice(11)}</b> à <b>{pending.wakeAt.slice(11)}</b> ({fmtDuration(durationMin(pending))}) ?
          </p>
          <p className="text-[11px] text-muted">Estimé d&apos;après ta dernière utilisation de l&apos;app hier soir et {pending.reason}.</p>
          <div className="grid grid-cols-3 gap-2">
            <button className="btn-primary col-span-1 px-2" onClick={() => saveSleep({ bedAt: pending.bedAt, wakeAt: pending.wakeAt, quality: null, source: "estimé", note: null })}>
              Oui
            </button>
            <Link href="/sport/?tab=sommeil" className="btn-ghost px-2">
              Corriger
            </Link>
            <button className="btn-ghost px-2 text-muted" onClick={dismissEstimate}>
              Ignorer
            </button>
          </div>
        </>
      ) : (
        <>
          {last && lastIsToday ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm">
                Cette nuit : <b className={durationMin(last) < (target - 1) * 60 ? "text-warn" : "text-ok"}>{fmtDuration(durationMin(last))}</b>
                <span className="text-xs text-muted">
                  {" "}
                  ({last.bedAt.slice(11)} → {last.wakeAt.slice(11)})
                </span>
              </p>
              {last.quality === null && (
                <div className="flex gap-0.5">
                  {QUALITY.map((q, i) => (
                    <button key={q} className="text-lg" aria-label={`Qualité ${i + 1}`} onClick={() => update("sleep", last.id, { quality: i + 1 }).then(() => import("@/lib/idb").then((m) => m.notify()))}>
                      {q}
                    </button>
                  ))}
                </div>
              )}
              {last.quality !== null && <span className="text-xl">{QUALITY[(last.quality ?? 3) - 1]}</span>}
            </div>
          ) : (
            <p className="text-xs text-muted">Pas encore de nuit enregistrée pour aujourd&apos;hui.</p>
          )}
          <p className="text-xs text-muted">
            {advice.firstEvent ? `Demain : ${advice.firstEvent.title} à ${advice.firstEvent.time}. ` : ""}
            Réveil conseillé <b className="text-text">{advice.wake}</b> → couche-toi vers <b className="text-text">{advice.bed}</b> ({target} h).
          </p>
          {(h >= 19 || h < 4) && (
            <button className="btn-ghost w-full" onClick={startSleep}>
              <Moon size={16} /> Je vais dormir
            </button>
          )}
        </>
      )}
    </section>
  );
}
