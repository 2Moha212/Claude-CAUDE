"use client";

import { useState, useTransition } from "react";
import { CalendarCheck, GraduationCap } from "lucide-react";
import { applyTimetable, loadedTimetable, TIMETABLE, TIMETABLE_SOURCE } from "@/lib/timetable";
import { useData } from "@/lib/useData";

/** Propose de charger (ou mettre à jour) l'emploi du temps KEDGE sur cet appareil. */
export default function TimetableCard() {
  const loaded = useData(loadedTimetable, []);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (loaded === undefined) return null;

  const upToDate = loaded === TIMETABLE_SOURCE;
  const exams = TIMETABLE.filter((r) => r[4] === "examen").length;
  const run = () =>
    start(async () => {
      const n = await applyTimetable();
      setMsg(`${n} créneaux chargés (dont ${exams} examens). Tes séances de sport et rappels repas sont conservés.`);
    });

  if (upToDate)
    return msg ? <p className="mb-3 rounded-xl bg-ok/10 p-3 text-xs text-ok">{msg}</p> : null;

  return (
    <section className="card mb-3 space-y-2 border-accent/50">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <GraduationCap size={18} className="text-accent" /> Emploi du temps KEDGE disponible
      </p>
      <p className="text-xs text-muted">
        {TIMETABLE.length - exams} cours et {exams} examens du 30 novembre au 15 janvier. Remplace les cours {loaded ? "de la version précédente" : "de démonstration"} ; muscu, foot et repas ne bougent pas.
      </p>
      <button className="btn-primary w-full" disabled={pending} onClick={run}>
        <CalendarCheck size={16} /> {pending ? "Chargement…" : loaded ? "Mettre à jour mon emploi du temps" : "Charger mon emploi du temps"}
      </button>
    </section>
  );
}
