import { PageHeader } from "@/components/ui";
import ProfileForm from "@/components/ProfileForm";
import { getProfile } from "@/lib/data";
import { prisma } from "@/lib/db";
import { daysBetween, formatDayShort } from "@/lib/dates";
import { logWeight } from "../actions/nutrition";
import { TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ProfilPage() {
  const profile = await getProfile();
  const logs = await prisma.weightLog.findMany({ orderBy: { date: "asc" } });

  // Rythme de prise sur les ~4 dernières semaines, en kg / mois.
  let pace: number | null = null;
  if (logs.length >= 2) {
    const last = logs[logs.length - 1];
    const ref = [...logs].reverse().find((l) => daysBetween(l.date, last.date) >= 21) ?? logs[0];
    const days = daysBetween(ref.date, last.date);
    if (days > 0) pace = ((last.weightKg - ref.weightKg) / days) * 30;
  }
  const advice =
    pace === null
      ? "Pèse-toi chaque matin au réveil pour suivre ton rythme."
      : pace > 0.6
        ? "Tu prends plus de 0,5 kg/mois : retire 100 à 150 kcal/jour pour limiter le gras (poignées d'amour)."
        : pace < 0.2
          ? "Prise trop lente : si tes charges stagnent, ajoute 100 à 150 kcal/jour."
          : "Rythme idéal pour une PDM propre (+0,25 à 0,5 kg/mois). Continue.";
  const recent = logs.slice(-8);
  const min = Math.min(...recent.map((l) => l.weightKg));
  const max = Math.max(...recent.map((l) => l.weightKg));

  return (
    <>
      <PageHeader title="Profil & objectifs" subtitle="Calcul du TDEE et des macros PDM" />

      <section className="card mb-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <TrendingUp size={16} className="text-accent" /> Suivi du poids
          </p>
          {pace !== null && (
            <span className="chip tabular-nums">
              {pace >= 0 ? "+" : ""}
              {pace.toFixed(2)} kg/mois
            </span>
          )}
        </div>
        {recent.length > 1 && (
          <div className="mt-3 flex h-20 items-end gap-1.5">
            {recent.map((l) => {
              const h = max === min ? 50 : 15 + ((l.weightKg - min) / (max - min)) * 85;
              return (
                <div key={l.id} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] tabular-nums text-muted">{l.weightKg}</span>
                  <div className="w-full rounded-t-md bg-accent/70" style={{ height: `${h}%` }} />
                  <span className="text-[9px] text-muted">{formatDayShort(l.date)}</span>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-xs text-muted">{advice}</p>
        <form action={logWeight} className="mt-3 flex gap-2">
          <input name="weightKg" type="number" step="0.1" inputMode="decimal" placeholder="Pesée du jour (kg)" className="input" />
          <button className="btn-primary shrink-0">Noter</button>
        </form>
      </section>

      <ProfileForm profile={profile} />
    </>
  );
}
