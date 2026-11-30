"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bot, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Loading, PageHeader } from "@/components/ui";
import { useData } from "@/lib/useData";
import { addDays, formatDayLong, isValidDay, toDayString } from "@/lib/dates";
import { computeRecap, GRADE_STYLE } from "@/lib/recap";
import { activeProvider } from "@/lib/aiKey";
import { askCoach } from "@/lib/coach";
import Rich from "@/components/Rich";

export default function BilanPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Bilan />
    </Suspense>
  );
}

function Bilan() {
  const param = useSearchParams().get("date");
  const data = useData(async () => {
    const today = toDayString();
    const day = isValidDay(param) ? param : today;
    const week = await Promise.all(Array.from({ length: 7 }, (_, i) => addDays(day, i - 6)).map((d) => computeRecap(d)));
    return { today, day, recap: week[6], week };
  }, [param]);
  const [avis, setAvis] = useState<{ day: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!data) return <Loading />;
  const { today, day, recap, week } = data;

  async function askAvis() {
    setBusy(true);
    setErr(null);
    try {
      const q = `Fais-moi le bilan de ma journée${day === today ? " d'aujourd'hui (pas encore finie)" : ""} : sommeil, nourriture, eau et sport. Commence par une phrase de synthèse, puis 2 points positifs et 2 choses à améliorer demain, concrètes et chiffrées. 6 à 8 lignes, ton motivant.`;
      const res = await askCoach([{ role: "user", text: q }], day);
      setAvis({ day, text: res.text });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Le coach ne répond pas pour le moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Bilan"
        subtitle={day === today ? `Aujourd'hui · ${formatDayLong(day)}` : formatDayLong(day)}
        action={
          <div className="flex gap-2">
            <Link href={`/bilan/?date=${addDays(day, -1)}`} replace className="btn-icon" aria-label="Jour précédent">
              <ChevronLeft size={18} />
            </Link>
            {day < today && (
              <Link href={`/bilan/?date=${addDays(day, 1)}`} replace className="btn-icon" aria-label="Jour suivant">
                <ChevronRight size={18} />
              </Link>
            )}
          </div>
        }
      />

      {/* 7 derniers jours */}
      <div className="mb-3 grid grid-cols-7 gap-1">
        {week.map((w) => (
          <Link key={w.day} href={`/bilan/?date=${w.day}`} replace className={`rounded-xl py-1.5 text-center ${w.day === day ? "bg-surface-2 ring-1 ring-accent" : "bg-surface"}`}>
            <p className="text-[10px] text-muted">{new Date(w.day + "T12:00").toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</p>
            <p className="text-base">{w.overall.emoji}</p>
          </Link>
        ))}
      </div>

      <section className="card mb-3">
        <p className="text-lg font-bold">
          {recap.overall.emoji} {recap.overall.title}
        </p>
        {recap.inProgress && <p className="text-xs text-muted">Bilan provisoire : la journée n&apos;est pas finie (bilan complet à partir de 21 h).</p>}
      </section>

      <div className="space-y-2">
        {recap.parts.map((p) => (
          <section key={p.key} className="card space-y-1 p-3" style={{ borderColor: `color-mix(in srgb, ${GRADE_STYLE[String(p.grade)].color} 45%, transparent)` }}>
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">
                {p.icon} {p.label}
              </p>
              <span className="text-xs font-medium" style={{ color: GRADE_STYLE[String(p.grade)].color }}>
                {GRADE_STYLE[String(p.grade)].dot} {p.verdict}
              </span>
            </div>
            <p className="text-xs text-muted">{p.detail}</p>
            {p.tip && <p className="text-xs">👉 {p.tip}</p>}
          </section>
        ))}
      </div>

      {recap.tips.length > 0 && (
        <section className="card mt-3 space-y-1">
          <p className="text-sm font-semibold">Pour {recap.inProgress ? "la suite de la journée" : "demain"}</p>
          {recap.tips.map((t) => (
            <p key={t} className="text-xs">
              • {t}
            </p>
          ))}
        </section>
      )}

      <section className="card mt-3 space-y-2">
        {avis?.day === day ? (
          <div className="text-sm leading-relaxed">
            <Rich text={avis.text} />
          </div>
        ) : (
          <p className="text-xs text-muted">Un avis personnalisé, écrit par le coach à partir de toute ta journée.</p>
        )}
        {activeProvider() ? (
          <button className="btn-ghost w-full" disabled={busy} onClick={askAvis}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Bot size={16} className="text-accent" />} {busy ? "Le coach analyse ta journée…" : avis?.day === day ? "Nouvel avis" : "Avis du coach"}
          </button>
        ) : (
          <Link href="/profil/#analyse-photo" className="text-xs text-accent underline">
            Active Gemini (gratuit) pour l&apos;avis du coach
          </Link>
        )}
        {err && <p className="text-xs text-danger [overflow-wrap:anywhere]">{err}</p>}
      </section>
    </>
  );
}
