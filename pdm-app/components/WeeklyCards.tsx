"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloudUpload, Loader2, Ruler } from "lucide-react";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { bodyTrend } from "@/lib/body";
import { exportData, lastBackup } from "@/lib/backup";
import { daysBetween, toDayString } from "@/lib/dates";

/** Rituels de la semaine sur l'accueil : check corps (poids + taille + photo) et sauvegarde des données. */
export default function WeeklyCards() {
  const logs = useData(() => all("weightLogs"), []);
  const [backup, setBackup] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const up = () => setBackup(lastBackup());
    up();
    window.addEventListener("pdm-backup", up);
    return () => window.removeEventListener("pdm-backup", up);
  }, []);
  if (!logs || backup === undefined) return null;

  const today = toDayString();
  const t = bodyTrend(logs, today);
  const needCheck = t.daysSinceCheck === null || t.daysSinceCheck >= 7;
  const backupAge = backup ? daysBetween(backup, today) : null;
  const needBackup = backupAge === null || backupAge >= 7;

  return (
    <>
      {needCheck && (
        <Link href="/progres/" className="card mt-3 flex items-center gap-3 py-3" data-testid="weekly-check">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-carbs/20 text-carbs">
            <Ruler size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Check de la semaine (2 min)</span>
            <span className="block text-xs text-muted">Poids + tour de taille + photo : muscle ou gras ?</span>
          </span>
          <span className="shrink-0 text-xs text-accent">Go →</span>
        </Link>
      )}
      {needBackup && (
        <div className="card mt-3 flex items-center gap-3 py-3" data-testid="weekly-backup">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-protein/20 text-protein">
            <CloudUpload size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{backupAge === null ? "Sauvegarde tes données" : `Dernière sauvegarde il y a ${backupAge} jours`}</span>
            <span className="block text-xs text-muted">Tout est sur ce téléphone : garde une copie dans Fichiers / iCloud</span>
          </span>
          <button
            className="btn-primary shrink-0 px-3 py-2 text-xs"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await exportData().finally(() => setBusy(false));
            }}
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : "Sauver"}
          </button>
        </div>
      )}
    </>
  );
}
