"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Play } from "lucide-react";
import { getPomodoro, type Pomodoro } from "@/lib/study";
import { nowTime, timeToMinutes } from "@/lib/dates";

/** Accueil : minuteur de révision en cours, ou bloc de révision du planning qui commence (≤ 30 min) / est en cours. */
export default function StudyCard({ events }: { events: { title: string; type: string; startTime: string; endTime: string }[] }) {
  const [pomo, setPomo] = useState<Pomodoro | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const up = () => setPomo(getPomodoro());
    up();
    setNow(Date.now());
    const t = setInterval(() => (setNow(Date.now()), up()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;

  if (pomo && pomo.endsAt > now) {
    const s = Math.round((pomo.endsAt - now) / 1000);
    return (
      <Link href={`/revisions/?subject=${encodeURIComponent(pomo.subject)}`} className="card mt-3 flex items-center gap-3 border-accent/50 py-3">
        <BookOpen size={20} className="text-accent" />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{pomo.phase === "focus" ? `Révision : ${pomo.subject}` : "Pause révisions"}</span>
        <span className="text-lg font-bold tabular-nums">
          {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
        </span>
      </Link>
    );
  }

  const t = timeToMinutes(nowTime());
  const block = events.find((e) => e.type === "revision" && timeToMinutes(e.startTime) - 30 <= t && t < timeToMinutes(e.endTime));
  if (!block) return null;
  const subject = block.title.replace(/^Révisions\s*:\s*/, "");
  return (
    <Link href={`/revisions/?subject=${encodeURIComponent(subject)}`} className="card mt-3 flex items-center gap-3 border-accent/50 py-3">
      <BookOpen size={20} className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{subject}</span>
        <span className="block text-xs text-muted">
          Révisions {block.startTime}–{block.endTime}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink">
        <Play size={12} /> Réviser
      </span>
    </Link>
  );
}
