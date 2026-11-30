"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bus, X } from "lucide-react";
import { busSettings, hm, nextBuses, pickBus } from "@/lib/bus";
import { get } from "@/lib/idb";
import { getEventsForDay } from "@/lib/data";
import { timeToMinutes, toDayString } from "@/lib/dates";
import { BASE } from "@/lib/basePath";
import { trajetKind } from "./Bus";

const ON_KEY = "pdm-bus-alert";
const DONE_KEY = "pdm-bus-alerted";
export const busAlertOn = () => {
  try {
    return localStorage.getItem(ON_KEY) !== "0";
  } catch {
    return true;
  }
};
export const setBusAlert = (on: boolean) => {
  try {
    localStorage.setItem(ON_KEY, on ? "1" : "0");
  } catch {
    /* rien */
  }
};

/**
 * Rappel « pars maintenant » : avant un trajet école / maison du jour, calcule le bus conseillé en temps réel et
 * prévient ~5 min avant l'heure où il faut partir (notification + bandeau). Ne marche que si l'app est ouverte
 * ou en arrière-plan récent (pas de push serveur sur un site statique).
 */
export default function BusWatcher() {
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    let stop = false;
    async function check() {
      if (stop || !busAlertOn()) return;
      const day = toDayString();
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const events = await getEventsForDay(day).catch(() => []);
      const e = events.find((x) => trajetKind(x) && timeToMinutes(x.startTime) - nowMin <= 45 && timeToMinutes(x.endTime) > nowMin);
      if (!e) return;
      const id = `${day}|${e.title}|${e.startTime}`;
      let done: string[] = [];
      try {
        done = JSON.parse(localStorage.getItem(DONE_KEY) ?? "[]");
      } catch {
        /* rien */
      }
      if (done.includes(id)) return;
      const profile = await get("profile", 1);
      if (!profile) return;
      const s = busSettings(profile);
      const kind = trajetKind(e)!;
      const route = kind === "out" ? s.out : s.back;
      const buses = await nextBuses(route).catch(() => null);
      if (!buses?.length) return;
      const at = (t: string) => {
        const d = new Date(`${day}T00:00:00`);
        d.setMinutes(timeToMinutes(t));
        return d;
      };
      const walk = kind === "out" ? s.walkMin : 3;
      const bus =
        kind === "out"
          ? pickBus(buses.filter((b) => b.departure.getTime() - walk * 60_000 > now.getTime() - 60_000), at(e.endTime))
          : buses.find((b) => b.departure.getTime() >= at(e.startTime).getTime() - 2 * 60_000);
      if (!bus) return;
      const leave = bus.departure.getTime() - walk * 60_000;
      const inMin = Math.round((leave - now.getTime()) / 60_000);
      if (inMin > 5) return; // trop tôt : on revérifie dans 30 s (les retards bougent)
      const delay = bus.realtime ? (bus.delayMin >= 2 ? ` (+${bus.delayMin} min de retard)` : bus.delayMin <= -2 ? ` (${-bus.delayMin} min d'avance !)` : " (à l'heure)") : "";
      const title = inMin <= 0 ? `🚌 Pars maintenant !` : `🚌 Pars dans ${inMin} min`;
      const body = `Bus ${route.line} à ${route.from.name} à ${hm(bus.departure)}${delay}${bus.arrival ? ` · arrivée ${route.to.name} ${hm(bus.arrival)}` : ""}`;
      localStorage.setItem(DONE_KEY, JSON.stringify([...done.filter((d) => d.startsWith(day)), id]));
      setToast({ title, body });
      navigator.vibrate?.([200, 100, 200]);
      try {
        if ("Notification" in window && Notification.permission === "granted") {
          const reg = await navigator.serviceWorker?.getRegistration?.(`${BASE}/`);
          if (reg) await reg.showNotification(title, { body, tag: `bus-${id}`, icon: `${BASE}/icons/icon-192.png` });
          else new Notification(title, { body });
        }
      } catch {
        /* bandeau seulement */
      }
    }
    check();
    const t = setInterval(check, 30_000);
    const onVis = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  if (!toast) return null;
  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-[#e30613]/60 bg-surface p-3 shadow-2xl" data-testid="bus-toast">
      <Bus size={20} className="mt-0.5 shrink-0 text-[#ff5a5f]" />
      <Link href="/bus/" className="min-w-0 flex-1" onClick={() => setToast(null)}>
        <p className="font-semibold">{toast.title}</p>
        <p className="text-xs text-muted">{toast.body}</p>
      </Link>
      <button className="p-1 text-muted" aria-label="Fermer" onClick={() => setToast(null)}>
        <X size={16} />
      </button>
    </div>
  );
}
