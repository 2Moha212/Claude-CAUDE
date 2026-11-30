"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus, SkipForward, Volume1 } from "lucide-react";
import { BASE } from "@/lib/basePath";

const DUR_KEY = "pdm-rest";
const DUCK_KEY = "pdm-rest-duck";
const read = (k: string, d: string) => {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* rien */
  }
};
export const restDuration = () => Number(read(DUR_KEY, "120")) || 120;

/**
 * Barre de repos (au-dessus du menu) : gros compte à rebours basé sur l'heure de fin (juste même app en arrière-plan),
 * −15 s / +30 s, durée par défaut mémorisée. Fin : vibration, notification si l'app est cachée, et petit « creux »
 * de volume Spotify pour l'entendre dans les écouteurs.
 */
export default function RestTimer({ end, setEnd }: { end: number | null; setEnd: (e: number | null) => void }) {
  const [now, setNow] = useState(Date.now());
  const [duck, setDuck] = useState(true);
  const [dur, setDur] = useState(120);
  const fired = useRef<number | null>(null);

  useEffect(() => {
    setDuck(read(DUCK_KEY, "1") === "1");
    setDur(restDuration());
  }, []);

  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [end]);

  useEffect(() => {
    if (!end || now < end || fired.current === end) return;
    fired.current = end;
    navigator.vibrate?.([300, 120, 300, 120, 300]);
    if (document.visibilityState !== "visible" && "Notification" in window && Notification.permission === "granted") {
      navigator.serviceWorker?.getRegistration?.(`${BASE}/`).then((r) => r?.showNotification("💪 Série suivante !", { body: "Fin du repos.", tag: "rest", icon: `${BASE}/icons/icon-192.png` }));
    }
    if (duck) import("@/lib/spotify").then((m) => m.duckCue());
    const t = setTimeout(() => setEnd(null), 4000);
    return () => clearTimeout(t);
  }, [now, end, duck, setEnd]);

  if (!end) return null;
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  const over = left === 0;
  const total = Math.max(1, dur);
  const pct = Math.min(100, (left / total) * 100);

  return (
    <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 px-3" data-testid="rest-timer">
      <div className={`mx-auto max-w-md overflow-hidden rounded-2xl border shadow-2xl ${over ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface"}`}>
        {!over && <div className="h-1 bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />}
        <div className="flex items-center gap-2 p-2.5">
          {over ? (
            <p className="flex-1 text-center text-lg font-bold">💪 Série suivante !</p>
          ) : (
            <>
              <button className="btn-icon" aria-label="Moins 15 secondes" onClick={() => setEnd(Math.max(Date.now() + 1000, end - 15_000))}>
                <Minus size={16} />
              </button>
              <div className="flex-1 text-center">
                <p className="text-3xl font-bold tabular-nums leading-none">
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
                </p>
                <p className="text-[10px] uppercase text-muted">repos</p>
              </div>
              <button className="btn-icon" aria-label="Plus 30 secondes" onClick={() => setEnd(end + 30_000)}>
                <Plus size={16} />
              </button>
              <button className="btn-icon" aria-label="Passer le repos" onClick={() => setEnd(null)}>
                <SkipForward size={16} />
              </button>
            </>
          )}
        </div>
        {!over && (
          <div className="flex items-center gap-1.5 border-t border-line px-2.5 py-1.5 text-[11px] text-muted">
            <span>Repos par défaut :</span>
            {[60, 90, 120, 180].map((s) => (
              <button
                key={s}
                className={`rounded-full px-2 py-0.5 ${dur === s ? "bg-accent/20 text-accent" : ""}`}
                onClick={() => {
                  write(DUR_KEY, String(s));
                  setDur(s);
                  setEnd(Date.now() + s * 1000);
                }}
              >
                {s < 120 ? `${s} s` : `${s / 60} min`}
              </button>
            ))}
            <button
              className={`ml-auto flex items-center gap-0.5 ${duck ? "text-[#1DB954]" : ""}`}
              title="Baisser Spotify à la fin du repos"
              onClick={() => {
                write(DUCK_KEY, duck ? "0" : "1");
                setDuck(!duck);
              }}
            >
              <Volume1 size={12} /> {duck ? "son" : "off"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
