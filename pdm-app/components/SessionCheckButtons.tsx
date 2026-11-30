"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { clearCheck, MISS_REASONS, setCheck } from "@/lib/checks";
import type { ScheduleEvent, SessionCheck } from "@/lib/types";

/** « ✅ Fait / ❌ Pas fait » pour une séance prévue ; toucher l'état affiché permet d'annuler. */
export default function SessionCheckButtons({ event, date, check, small = false }: { event: ScheduleEvent; date: string; check?: SessionCheck; small?: boolean }) {
  const [askReason, setAskReason] = useState(false);
  const size = small ? "py-1 text-[11px]" : "py-1.5 text-xs";

  if (check)
    return (
      <button
        className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 font-semibold ${size} ${check.status === "fait" ? "bg-ok/15 text-ok" : "bg-danger/15 text-danger"}`}
        onClick={() => clearCheck(check.eventId, date)}
        title="Toucher pour annuler"
      >
        {check.status === "fait" ? <Check size={12} /> : <X size={12} />}
        {check.status === "fait" ? "Faite" : `Pas faite${check.reason ? ` · ${check.reason}` : ""}`}
        <span className="font-normal opacity-60">· annuler</span>
      </button>
    );

  if (askReason)
    return (
      <div className="mt-1.5 space-y-1.5">
        <p className="text-[11px] text-muted">Pourquoi ? (facultatif)</p>
        <div className="flex flex-wrap gap-1">
          {MISS_REASONS.map((r) => (
            <button key={r} className="chip py-1 text-[11px]" onClick={() => setCheck(event, date, "pas_fait", r)}>
              {r}
            </button>
          ))}
          <button className="chip py-1 text-[11px]" onClick={() => setCheck(event, date, "pas_fait", null)}>
            Sans raison
          </button>
          <button className="chip py-1 text-[11px] text-muted" onClick={() => setAskReason(false)}>
            Retour
          </button>
        </div>
      </div>
    );

  return (
    <div className="mt-1.5 flex gap-1.5">
      <button className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-ok/15 px-2 font-semibold text-ok ${size}`} onClick={() => setCheck(event, date, "fait")}>
        <Check size={13} /> Fait
      </button>
      <button className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-danger/15 px-2 font-semibold text-danger ${size}`} onClick={() => setAskReason(true)}>
        <X size={13} /> Pas fait
      </button>
    </div>
  );
}

/** Retrouve le suivi d'un créneau (par id, ou par titre si le planning a été recalculé). */
export function findCheck(checks: SessionCheck[], e: ScheduleEvent) {
  return checks.find((c) => c.eventId === e.id) ?? checks.find((c) => c.title === e.title && c.type === e.type);
}
