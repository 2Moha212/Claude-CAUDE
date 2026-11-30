"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Download, RotateCcw, TrendingUp, Upload } from "lucide-react";
import { Loading, PageHeader } from "@/components/ui";
import ProfileForm from "@/components/ProfileForm";
import AiKeyCard from "@/components/AiKeyCard";
import { SpotifySettings } from "@/components/Spotify";
import { getProfile } from "@/lib/data";
import { all } from "@/lib/idb";
import { daysBetween, formatDayShort } from "@/lib/dates";
import { logWeight } from "@/lib/actions/nutrition";
import { exportData, importData } from "@/lib/backup";
import { resetDemo } from "@/lib/seed";
import { useData } from "@/lib/useData";

export default function ProfilPage() {
  const data = useData(async () => {
    const [profile, logs] = await Promise.all([getProfile(), all("weightLogs")]);
    return { profile, logs: logs.sort((a, b) => a.date.localeCompare(b.date)) };
  }, []);

  return (
    <>
      <PageHeader title="Profil & objectifs" subtitle="Calcul du TDEE et des macros PDM" />
      {!data ? (
        <Loading />
      ) : (
        <>
          <WeightCard logs={data.logs} />
          {/* key : réinitialise le formulaire après un import ou une remise à zéro */}
          <ProfileForm key={JSON.stringify(data.profile)} profile={data.profile} />
          <AiKeyCard />
          <SpotifySettings />
          <DataCard />
        </>
      )}
    </>
  );
}

function WeightCard({ logs }: { logs: { id: number; date: string; weightKg: number }[] }) {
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
      <Link href="/progres/" className="mt-2 block text-xs font-semibold text-accent">
        Tour de taille, photos et courbes → Progrès
      </Link>
      <form action={logWeight} className="mt-3 flex gap-2">
        <input name="weightKg" type="number" step="0.1" inputMode="decimal" placeholder="Pesée du jour (kg)" className="input" />
        <button className="btn-primary shrink-0">Noter</button>
      </form>
    </section>
  );
}

function DataCard() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section className="card mt-3 space-y-3">
      <div>
        <p className="text-sm font-semibold">Mes données</p>
        <p className="text-xs text-muted">
          Tout est enregistré uniquement sur cet appareil, dans ce navigateur. Exporte une sauvegarde de temps en temps (et avant de changer de téléphone ou de vider Safari).
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => exportData().then((r) => r !== "cancelled" && setMsg("Sauvegarde enregistrée (photos comprises)."))}>
          <Download size={16} /> Exporter
        </button>
        <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> Importer
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (!confirm("Remplacer toutes les données de cet appareil par cette sauvegarde ?")) return;
          try {
            await importData(f);
            setMsg("Sauvegarde importée.");
          } catch (err) {
            setMsg(err instanceof Error ? err.message : "Import impossible.");
          }
        }}
      />
      <button
        className="flex items-center gap-1.5 text-xs text-danger"
        onClick={async () => {
          if (!confirm("Effacer toutes tes données et recharger les données de démonstration ?")) return;
          await resetDemo();
          setMsg("Données de démonstration rechargées.");
        }}
      >
        <RotateCcw size={12} /> Tout effacer et remettre les données de démo
      </button>
      {msg && <p className="text-xs text-accent">{msg}</p>}
    </section>
  );
}
