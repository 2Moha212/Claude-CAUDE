"use client";

import { useEffect, useState } from "react";
import { MapPin, Radio } from "lucide-react";
import { eventStyle, type LiteEvent } from "@/lib/events";
import { toDayString } from "@/lib/dates";
import { notify } from "@/lib/idb";
import EventIcon from "./EventIcon";

function toSec(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 3600 + m * 60;
}

function fmtCountdown(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} h ${m.toString().padStart(2, "0")}`;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function fmtIn(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.ceil((s % 3600) / 60);
  if (h > 0) return `dans ${h} h ${m.toString().padStart(2, "0")}`;
  return `dans ${m} min`;
}

export default function LiveBanner({ day, today, tomorrow }: { day: string; today: LiteEvent[]; tomorrow: LiteEvent[] }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Passage à minuit (ou app rouverte un autre jour) : on recharge les données du nouveau jour.
  const changed = now ? toDayString(now) !== day : false;
  useEffect(() => {
    if (changed) notify();
  }, [changed]);

  if (!now) return <div className="card h-[132px] animate-pulse" />;

  const sec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  // Les repas sont des rappels : ils ne masquent pas un cours ou une séance en cours.
  const current = today
    .filter((e) => toSec(e.startTime) <= sec && sec < toSec(e.endTime))
    .sort((a, b) => (a.type === "repas" ? 1 : 0) - (b.type === "repas" ? 1 : 0))[0];
  const upcoming = today.filter((e) => toSec(e.startTime) > sec && e.id !== current?.id);
  const next = upcoming[0] ?? tomorrow[0];
  const nextIsTomorrow = !upcoming[0] && !!tomorrow[0];

  return (
    <section
      className="card relative overflow-hidden"
      style={current && current.type !== "repas" ? { background: `${eventStyle(current.type).color}1f`, borderColor: `${eventStyle(current.type).color}66` } : undefined}
    >
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
        <span className="relative flex h-2.5 w-2.5">
          <span className={`absolute inline-flex h-full w-full rounded-full ${current ? "animate-ping bg-danger" : ""} opacity-75`} />
          <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${current ? "bg-danger" : "bg-muted"}`} />
        </span>
        <span className={current ? "text-danger" : "text-muted"}>En direct</span>
        <span className="ml-auto tabular-nums text-muted">{now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
      </div>

      {current ? (
        <CurrentBlock e={current} sec={sec} />
      ) : (
        <div className="flex items-center gap-3 py-1">
          <Radio className="text-muted" size={22} />
          <p className="text-sm text-muted">Rien en cours — temps libre.</p>
        </div>
      )}

      {next && (
        <div className="mt-3 flex items-center gap-3 border-t border-line pt-3 text-sm">
          <EventIcon type={next.type} size={28} />
          <div className="min-w-0 flex-1">
            <p className="truncate">
              <span className="text-muted">Ensuite : </span>
              <span className="font-medium">{next.title}</span>
            </p>
            <p className="text-xs text-muted">
              {nextIsTomorrow ? "demain" : fmtIn(toSec(next.startTime) - sec)} · {next.startTime}–{next.endTime}
              {next.location ? ` · ${next.location}` : ""}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function CurrentBlock({ e, sec }: { e: LiteEvent; sec: number }) {
  const start = toSec(e.startTime);
  const end = toSec(e.endTime);
  const pct = Math.min(100, ((sec - start) / Math.max(1, end - start)) * 100);
  const st = eventStyle(e.type);
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <EventIcon type={e.type} size={44} />
          <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: st.color }}>
            {st.label} en cours
          </p>
          <h2 className="truncate text-lg font-bold leading-tight">{e.title}</h2>
          <p className="flex items-center gap-1 text-xs text-muted">
            {e.startTime}–{e.endTime}
            {e.location && (
              <>
                <MapPin size={12} className="ml-1" /> {e.location}
              </>
            )}
          </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] uppercase tracking-wide text-muted">fin dans</p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: st.color }}>
            {fmtCountdown(end - sec)}
          </p>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full transition-[width] duration-1000" style={{ width: `${pct}%`, background: st.color }} />
      </div>
    </div>
  );
}
