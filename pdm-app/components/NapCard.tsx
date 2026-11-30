"use client";

import { useEffect, useRef, useState } from "react";
import { AlarmClock, BedSingle, X } from "lucide-react";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { toDayString } from "@/lib/dates";
import { BASE } from "@/lib/basePath";
import { cancelNap, durationMin, endNap, fmtDuration, fromLocal, napsOf, napSlotToday, napStarted, NAP_OPTIONS, startNap } from "@/lib/sleep";

const VIOLET = "#a78bfa";

/** Sieste : choix de la durée, compte à rebours (vibration / notification si l'app est ouverte), créneau libre conseillé. */
export default function NapCard({ compact = false }: { compact?: boolean }) {
  const data = useData(async () => {
    const logs = await all("sleep");
    return { nap: napStarted(), today: napsOf(logs, toDayString()), slot: await napSlotToday() };
  }, []);
  const [now, setNow] = useState(() => Date.now());
  const rang = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const nap = data?.nap ?? null;
  const endAt = nap ? fromLocal(nap.at).getTime() + nap.target * 60_000 : 0;
  const left = nap ? Math.round((endAt - now) / 1000) : 0;

  // Fin de la sieste : vibration + notification (tant que l'app est ouverte).
  useEffect(() => {
    if (!nap || left > 0 || rang.current) return;
    rang.current = true;
    navigator.vibrate?.([400, 200, 400, 200, 400]);
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      navigator.serviceWorker
        ?.getRegistration?.(`${BASE}/`)
        .then((reg) => reg?.showNotification("😴 Fin de la sieste", { body: "Debout ! Un grand verre d'eau et c'est reparti.", tag: "nap" }))
        .catch(() => null);
    }
  }, [nap, left]);
  useEffect(() => {
    if (!nap) rang.current = false;
  }, [nap]);

  if (!data) return null;
  const h = new Date(now).getHours();
  const total = data.today.reduce((a, l) => a + durationMin(l), 0);
  if (compact && !nap && (h < 11 || h >= 18)) return null; // sur l'accueil : seulement en journée

  const mm = Math.floor(Math.abs(left) / 60);
  const ss = Math.abs(left) % 60;

  return (
    <section className="card mt-3 space-y-2.5" style={{ background: `${VIOLET}14`, borderColor: `${VIOLET}55` }}>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-medium" style={{ color: VIOLET }}>
          <BedSingle size={14} /> Sieste
        </p>
        {total > 0 && <span className="text-[11px] text-muted">Aujourd&apos;hui : {fmtDuration(total)}</span>}
      </div>

      {nap ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm">{left > 0 ? "Fin de la sieste dans" : "⏰ C'est l'heure de te lever !"}</p>
              <p className="text-3xl font-bold tabular-nums" style={{ color: left > 0 ? VIOLET : "var(--color-warn)" }}>
                {left > 0 ? `${mm}:${String(ss).padStart(2, "0")}` : `+${mm} min`}
              </p>
            </div>
            <button className="btn-icon" aria-label="Annuler la sieste" onClick={cancelNap}>
              <X size={16} />
            </button>
          </div>
          <button className="btn-primary w-full" onClick={() => endNap()}>
            <AlarmClock size={16} /> Je me lève
          </button>
          <p className="text-[11px] text-muted">
            Mets aussi un minuteur iPhone de {nap.target} min : l&apos;app ne peut sonner que si elle reste ouverte.
          </p>
        </>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            {NAP_OPTIONS.map((o) => (
              <button key={o.min} className="btn-ghost flex-col gap-0 px-1 py-2" onClick={() => startNap(o.min)}>
                <span className="text-sm font-semibold">{o.label}</span>
                <span className="text-[10px] font-normal text-muted">{o.hint}</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted">
            {data.slot ? `Créneau libre aujourd'hui : ${data.slot.start}–${data.slot.end}. ` : h < 17 ? "Pas de créneau libre de 30 min entre 12:30 et 16:30 aujourd'hui. " : ""}
            {h >= 16 ? "Après 16 h, une sieste risque de gêner ta nuit : garde-la courte." : "Idéal entre 13 h et 15 h, 20 à 30 min pour ne pas être dans le gaz."}
          </p>
        </>
      )}
    </section>
  );
}
