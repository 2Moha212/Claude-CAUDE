"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bus, RefreshCw } from "lucide-react";
import { busSettings, hm, nextBuses, pickBus, type BusPass, type BusRoute } from "@/lib/bus";
import { get } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { timeToMinutes, toDayString } from "@/lib/dates";
import type { EventWithTemplate } from "@/lib/data";

/** Horaires temps réel d'un itinéraire, rafraîchis toutes les 30 s. */
export function useBuses(route: BusRoute | null) {
  const [buses, setBuses] = useState<BusPass[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const key = route ? `${route.from.ref}>${route.to.ref}>${route.dir}` : "";

  const refresh = useCallback(async () => {
    if (!route) return;
    try {
      setBuses(await nextBuses(route));
      setError(null);
      setUpdatedAt(new Date());
    } catch (e) {
      setError(navigator.onLine === false ? "Pas de connexion internet." : e instanceof Error && e.name === "AbortError" ? "TBM ne répond pas." : "Horaires TBM indisponibles pour le moment.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    setBuses(null);
    refresh();
    const t = setInterval(refresh, 30_000);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  return { buses, error, updatedAt, refresh };
}

export function minutesUntil(d: Date, now = new Date()) {
  return Math.round((d.getTime() - now.getTime()) / 60_000);
}

export function Delay({ b }: { b: BusPass }) {
  if (!b.realtime) return <span className="text-[11px] text-muted">théorique</span>;
  if (b.delayMin >= 2) return <span className="text-[11px] font-semibold text-warn">+{b.delayMin} min</span>;
  if (b.delayMin <= -2) return <span className="text-[11px] font-semibold text-warn">{b.delayMin} min (en avance)</span>;
  return <span className="text-[11px] font-semibold text-accent">à l&apos;heure</span>;
}

const atDay = (day: string, t: string) => {
  const d = new Date(`${day}T00:00:00`);
  d.setMinutes(timeToMinutes(t));
  return d;
};

export type TrajetKind = "out" | "back";
export function trajetKind(e: { type: string; title: string }): TrajetKind | null {
  if (e.type !== "trajet") return null;
  if (/école|ecole|kedge/i.test(e.title)) return "out";
  if (/maison/i.test(e.title) && !/salle/i.test(e.title)) return "back";
  return null;
}

/** Bus conseillé pour un trajet du planning (aller : arriver avant le cours ; retour : premier bus après la fin). */
export function BusHint({ event, day, compact }: { event: Pick<EventWithTemplate, "type" | "title" | "startTime" | "endTime">; day: string; compact?: boolean }) {
  const kind = trajetKind(event);
  const profile = useData(() => get("profile", 1), []);
  const start = atDay(day, event.startTime);
  const now = new Date();
  const soon = day === toDayString() && start.getTime() - now.getTime() < 120 * 60_000 && atDay(day, event.endTime).getTime() > now.getTime() - 10 * 60_000;
  const s = profile ? busSettings(profile) : null;
  const route = kind && s && soon ? (kind === "out" ? s.out : s.back) : null;
  const { buses, error } = useBuses(route);

  if (!kind) return null;
  if (!soon)
    return day >= toDayString() ? (
      <p className="mt-1 flex items-center gap-1 text-xs text-muted">
        <Bus size={12} /> Bus {kind === "out" ? s?.out.line ?? "34" : s?.back.line ?? "34"} : horaires en direct ~2 h avant
      </p>
    ) : null;
  if (!s) return null;

  // Aller : on doit être arrivé pour la fin du créneau trajet (= début du cours). Retour : bus après la fin des cours.
  let bus: BusPass | null = null;
  if (buses) {
    if (kind === "out") bus = pickBus(buses.filter((b) => minutesUntil(b.departure) >= s.walkMin), atDay(day, event.endTime));
    else bus = buses.find((b) => b.departure.getTime() >= start.getTime() - 2 * 60_000) ?? buses[0] ?? null;
  }

  return (
    <Link href="/bus/" className={`mt-1.5 block rounded-lg bg-[#e30613]/10 px-2.5 py-1.5 text-xs ${compact ? "" : ""}`}>
      <p className="flex items-center gap-1.5 font-semibold">
        <Bus size={13} className="text-[#ff5a5f]" /> Bus {route!.line} · {route!.from.name} → {route!.to.name}
      </p>
      {error ? (
        <p className="text-muted">{error}</p>
      ) : !buses ? (
        <p className="text-muted">Recherche des horaires en direct…</p>
      ) : !bus ? (
        <p className="text-muted">Aucun bus annoncé dans les 2 prochaines heures.</p>
      ) : (
        <p className="mt-0.5">
          <b className="tabular-nums">{hm(bus.departure)}</b> ({minutesUntil(bus.departure) <= 0 ? "maintenant" : `dans ${minutesUntil(bus.departure)} min`}) <Delay b={bus} />
          {bus.arrival && <> · arrivée {hm(bus.arrival)}</>}
          {kind === "out" && <> · pars de chez toi à <b>{hm(new Date(bus.departure.getTime() - s.walkMin * 60_000))}</b></>}
        </p>
      )}
    </Link>
  );
}

/** Carte d'accueil : affichée quand un trajet école / maison approche (≤ 2 h). */
export function BusCard({ events, day }: { events: Pick<EventWithTemplate, "id" | "type" | "title" | "startTime" | "endTime">[]; day: string }) {
  const now = new Date();
  const e = events.find((x) => {
    if (!trajetKind(x)) return false;
    const st = atDay(day, x.startTime).getTime();
    return st - now.getTime() < 120 * 60_000 && atDay(day, x.endTime).getTime() > now.getTime() - 10 * 60_000;
  });
  if (!e) return null;
  return (
    <div className="card mt-3 py-3">
      <p className="flex items-center justify-between text-xs font-medium text-muted">
        <span>
          {e.title} · {e.startTime}–{e.endTime}
        </span>
        <Link href="/bus/" className="text-accent">
          Tous les bus →
        </Link>
      </p>
      <BusHint event={e} day={day} />
    </div>
  );
}

export function RefreshButton({ onClick, updatedAt }: { onClick: () => void; updatedAt: Date | null }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1 text-xs text-muted active:text-accent">
      <RefreshCw size={12} /> {updatedAt ? `à jour ${hm(updatedAt)}` : "actualiser"}
    </button>
  );
}
