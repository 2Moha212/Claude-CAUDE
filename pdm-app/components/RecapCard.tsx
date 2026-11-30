"use client";

import Link from "next/link";
import { ChevronRight, ClipboardCheck } from "lucide-react";
import { useData } from "@/lib/useData";
import { addDays, toDayString } from "@/lib/dates";
import { computeRecap, GRADE_STYLE } from "@/lib/recap";

/** Accueil : bilan d'hier le matin (avant midi), bilan du jour ensuite. */
export default function RecapCard() {
  const recap = useData(async () => {
    const today = toDayString();
    const day = new Date().getHours() < 12 ? addDays(today, -1) : today;
    return computeRecap(day);
  }, []);
  if (!recap) return null;
  const yesterday = recap.day !== toDayString();
  return (
    <Link href={`/bilan/?date=${recap.day}`} className="card mt-3 block space-y-2 active:scale-[0.99]">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
          <ClipboardCheck size={14} /> {yesterday ? "Bilan d'hier" : recap.inProgress ? "Bilan du jour (en cours)" : "Bilan du jour"}
        </p>
        <ChevronRight size={16} className="text-muted" />
      </div>
      <p className="font-semibold">
        {recap.overall.emoji} {recap.overall.title}
      </p>
      <div className="grid grid-cols-4 gap-1.5 text-center">
        {recap.parts.map((p) => (
          <div key={p.key} className="rounded-xl bg-surface-2 px-1 py-1.5">
            <p className="text-base leading-none">{p.icon}</p>
            <p className="mt-1 text-[10px] text-muted">
              {GRADE_STYLE[String(p.grade)].dot} {p.label}
            </p>
          </div>
        ))}
      </div>
      {recap.tips[0] && <p className="text-xs text-muted">👉 {recap.tips[0]}</p>}
    </Link>
  );
}
