"use client";

import { update, notify } from "./idb";
import type { Profile } from "./types";

// Horaires TBM en temps réel (open data Bordeaux Métropole, flux SIRI-Lite).
// La clé ci-dessous est la clé publique publiée par Bordeaux Métropole pour l'open data (pas un secret).
const BASE = "https://bdx.mecatran.com/utw/ws/siri/2.0/bordeaux";
const KEY = "opendata-bordeaux-metropole-flux-gtfs-rt";

export interface BusStop {
  ref: string;
  name: string;
}
export interface BusRoute {
  lineRef: string;
  line: string;
  dir: string; // sens SIRI (0 / 1)
  from: BusStop;
  to: BusStop;
}

export const DEFAULT_OUT: BusRoute = {
  lineRef: "bordeaux:Line:34:LOC",
  line: "34",
  dir: "1",
  from: { ref: "bordeaux:StopPoint:BP:590:LOC", name: "Village 4" },
  to: { ref: "bordeaux:StopPoint:BP:841:LOC", name: "Ecole de Management" },
};
export const DEFAULT_BACK: BusRoute = {
  lineRef: "bordeaux:Line:34:LOC",
  line: "34",
  dir: "0",
  from: { ref: "bordeaux:StopPoint:BP:475:LOC", name: "Ecole de Management" },
  to: { ref: "bordeaux:StopPoint:BP:1591:LOC", name: "Village 4" },
};

export function busSettings(p: Profile) {
  return { out: p.busOut ?? DEFAULT_OUT, back: p.busBack ?? DEFAULT_BACK, walkMin: p.busWalkMin ?? 5 };
}

export async function saveBusSettings(patch: Partial<Pick<Profile, "busOut" | "busBack" | "busWalkMin">>) {
  await update("profile", 1, patch);
  notify();
}

interface Visit {
  journey: string;
  lineRef: string;
  dir: string;
  destination: string;
  aimed: Date;
  expected: Date | null;
}

interface SiriVisit {
  MonitoredVehicleJourney: {
    LineRef: { value: string };
    DirectionRef?: { value: string };
    FramedVehicleJourneyRef?: { DatedVehicleJourneyRef?: string };
    DestinationName?: { value: string }[];
    MonitoredCall?: { AimedDepartureTime?: string; AimedArrivalTime?: string; ExpectedDepartureTime?: string; ExpectedArrivalTime?: string };
  };
}

async function stopVisits(stopRef: string, kind: "dep" | "arr"): Promise<Visit[]> {
  const url = `${BASE}/stop-monitoring.json?AccountKey=${KEY}&MonitoringRef=${encodeURIComponent(stopRef)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`TBM a répondu ${res.status}`);
    const data = (await res.json()) as { Siri?: { ServiceDelivery?: { StopMonitoringDelivery?: { MonitoredStopVisit?: SiriVisit[] }[] } } };
    const visits = data.Siri?.ServiceDelivery?.StopMonitoringDelivery?.[0]?.MonitoredStopVisit ?? [];
    return visits
      .map((v) => {
        const j = v.MonitoredVehicleJourney;
        const c = j.MonitoredCall ?? {};
        const aimed = kind === "dep" ? c.AimedDepartureTime ?? c.AimedArrivalTime : c.AimedArrivalTime ?? c.AimedDepartureTime;
        const expected = kind === "dep" ? c.ExpectedDepartureTime ?? c.ExpectedArrivalTime : c.ExpectedArrivalTime ?? c.ExpectedDepartureTime;
        return {
          journey: j.FramedVehicleJourneyRef?.DatedVehicleJourneyRef ?? "",
          lineRef: j.LineRef.value,
          dir: j.DirectionRef?.value ?? "",
          destination: j.DestinationName?.[0]?.value ?? "",
          aimed: aimed ? new Date(aimed) : null,
          expected: expected ? new Date(expected) : null,
        };
      })
      .filter((v): v is Visit => v.aimed !== null);
  } finally {
    clearTimeout(timer);
  }
}

export interface BusPass {
  journey: string;
  destination: string;
  aimed: Date; // départ prévu à l'arrêt de départ
  departure: Date; // départ estimé (temps réel) sinon prévu
  realtime: boolean;
  delayMin: number;
  arrival: Date | null; // arrivée estimée à l'arrêt d'arrivée (même bus)
}

/** Prochains bus de l'itinéraire, avec retard et heure d'arrivée (même course retrouvée à l'arrêt d'arrivée). */
export async function nextBuses(route: BusRoute, now = new Date()): Promise<BusPass[]> {
  const [from, to] = await Promise.all([stopVisits(route.from.ref, "dep"), stopVisits(route.to.ref, "arr").catch(() => [] as Visit[])]);
  const arrivals = new Map(to.filter((v) => v.lineRef === route.lineRef).map((v) => [v.journey, v.expected ?? v.aimed]));
  return from
    .filter((v) => v.lineRef === route.lineRef && (!route.dir || v.dir === route.dir))
    .map((v) => {
      const departure = v.expected ?? v.aimed;
      return {
        journey: v.journey,
        destination: v.destination,
        aimed: v.aimed,
        departure,
        realtime: v.expected !== null,
        delayMin: v.expected ? Math.round((v.expected.getTime() - v.aimed.getTime()) / 60_000) : 0,
        arrival: arrivals.get(v.journey) ?? null,
      };
    })
    .filter((b) => b.departure.getTime() > now.getTime() - 60_000)
    .sort((a, b) => a.departure.getTime() - b.departure.getTime());
}

/** Bus conseillé : le dernier qui arrive avant l'échéance (avec marge), sinon le prochain. */
export function pickBus(buses: BusPass[], arriveBy?: Date | null, marginMin = 5): BusPass | null {
  if (!buses.length) return null;
  if (arriveBy) {
    const limit = arriveBy.getTime() - marginMin * 60_000;
    const ok = buses.filter((b) => (b.arrival ?? new Date(b.departure.getTime() + 8 * 60_000)).getTime() <= limit);
    if (ok.length) return ok[ok.length - 1];
  }
  return buses[0];
}

export const hm = (d: Date) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** Arrêts d'une ligne (pour changer d'arrêt) ; liste mise en cache sur l'appareil. */
export async function lineStops(lineRef: string): Promise<BusStop[]> {
  const cacheKey = `pdm-tbm-stops-${lineRef}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch {
    /* rien */
  }
  const res = await fetch(`${BASE}/stoppoints-discovery.json?AccountKey=${KEY}`);
  const data = (await res.json()) as { Siri: { StopPointsDelivery: { AnnotatedStopPointRef: { StopPointRef: { value: string }; StopName: { value: string }; Lines?: { value: string }[] }[] } } };
  const stops = data.Siri.StopPointsDelivery.AnnotatedStopPointRef.filter((s) => s.Lines?.some((l) => l.value === lineRef))
    .map((s) => ({ ref: s.StopPointRef.value, name: s.StopName.value }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  try {
    localStorage.setItem(cacheKey, JSON.stringify(stops));
  } catch {
    /* rien */
  }
  return stops;
}
