"use client";

import { useState, useTransition } from "react";
import { BookOpen, CalendarCheck, GraduationCap, RotateCcw, Sparkles } from "lucide-react";
import { applyTimetable, loadedTimetable, TIMETABLE, TIMETABLE_SOURCE } from "@/lib/timetable";
import { clearPlan, COMMUTE_MIN, GYM_COMMUTE_MIN, PLAN_VERSION, generatePlan, type PlanSummary } from "@/lib/planner";
import { getProfile } from "@/lib/data";
import { formatDayShort } from "@/lib/dates";
import { useData } from "@/lib/useData";

function describe(s: PlanSummary) {
  const h = Math.round(s.revisionMinutes / 60);
  const parts = [`${s.moved} séance${s.moved > 1 ? "s" : ""} décalée${s.moved > 1 ? "s" : ""}`, `${s.postponed} reportée${s.postponed > 1 ? "s" : ""} au lendemain`, `${s.cardioMerged} cardio regroupé${s.cardioMerged > 1 ? "s" : ""} avec la muscu`, `${s.revisions} créneaux de révision (${h} h)`, `${s.trips} trajets ajoutés`];
  const dot = (t: string) => (t.endsWith(".") ? t : `${t}.`);
  let msg = `Planning du ${formatDayShort(s.from)} au ${formatDayShort(s.to)} : ${parts.join(", ")}.`;
  if (s.skipped.length) msg += ` ${s.skipped.length} séance${s.skipped.length > 1 ? "s" : ""} sans créneau même en la reportant : ${dot(s.skipped.map((x) => `${x.title} le ${formatDayShort(x.date)}`).join(", "))}`;
  return msg;
}

/** Assistant de l'onglet Planning : charge l'emploi du temps puis organise sport + révisions autour. */
export default function TimetableCard() {
  const state = useData(async () => ({ loaded: await loadedTimetable(), profile: await getProfile() }), []);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!state) return null;

  const exams = TIMETABLE.filter((r) => r[4] === "examen").length;
  const timetableOk = state.loaded === TIMETABLE_SOURCE;
  const planOk = !!state.profile.planTo && state.profile.planBuiltFor === `${state.loaded}#${PLAN_VERSION}`;
  const planOutdated = !!state.profile.planTo && !planOk;

  const run = () =>
    start(async () => {
      if (!timetableOk) await applyTimetable();
      const s = await generatePlan();
      setMsg(s ? describe(s) : "Aucun cours daté : rien à organiser.");
    });

  if (timetableOk && planOk)
    return msg ? (
      <p className="mb-3 flex items-start gap-2 rounded-xl bg-ok/10 p-3 text-xs text-ok">
        <Sparkles size={14} className="mt-0.5 shrink-0" />
        {msg}
      </p>
    ) : null;

  return (
    <section className="card mb-3 space-y-2 border-accent/50">
      <p className="flex items-center gap-2 text-sm font-semibold">
        {timetableOk ? <BookOpen size={18} className="text-accent" /> : <GraduationCap size={18} className="text-accent" />}
        {!timetableOk ? "Emploi du temps KEDGE disponible" : planOutdated ? "Mettre à jour mon planning" : "Organiser mes séances et mes révisions"}
      </p>
      <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted">
        {!timetableOk && (
          <li>
            {TIMETABLE.length - exams} cours et {exams} examens du 30 novembre au 15 janvier (remplacent les cours de démo).
          </li>
        )}
        <li>{COMMUTE_MIN} min de trajet maison ↔ école autour des cours en présentiel (pas pour « À distance ») et {GYM_COMMUTE_MIN} min maison ↔ salle autour de chaque séance à la salle.</li>
        <li>Tes séances (Push, Pull, foot, marche) gardent leur jour et sont décalées sur le créneau libre le plus proche, jamais avant un examen ; si la journée est trop chargée, la muscu est reportée au lendemain. Le cardio est toujours fait juste après une muscu (pas de trajet pour lui seul).</li>
        <li>Blocs de révision de 1 h 30 pour chaque partiel, plus nombreux quand l&apos;examen approche.</li>
      </ul>
      <button className="btn-primary w-full" disabled={pending} onClick={run}>
        <CalendarCheck size={16} /> {pending ? "Organisation…" : !timetableOk ? "Charger mon emploi du temps et organiser" : planOutdated ? "Mettre à jour mon planning" : "Organiser mon planning"}
      </button>
    </section>
  );
}

/** Petits boutons en bas du planning : recalculer après une modification, ou revenir aux horaires habituels. */
export function PlanTools() {
  const profile = useData(getProfile, []);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!profile?.planTo) return null;
  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <button
          className="flex items-center gap-1 text-accent"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const s = await generatePlan();
              setMsg(s ? describe(s) : null);
            })
          }
        >
          <Sparkles size={12} /> Recalculer séances et révisions
        </button>
        <button
          className="flex items-center gap-1 text-muted"
          disabled={pending}
          onClick={() =>
            start(async () => {
              if (!confirm("Supprimer le planning automatique (séances décalées, révisions, trajets) et revenir aux horaires habituels ?")) return;
              await clearPlan();
              setMsg("Planning automatique supprimé.");
            })
          }
        >
          <RotateCcw size={12} /> Revenir aux horaires habituels
        </button>
      </div>
      <p className="text-[11px] text-muted">
        Planning automatique jusqu&apos;au {formatDayShort(profile.planTo)}. Tu peux modifier chaque créneau à la main ; « Recalculer » repart de tes horaires habituels.
      </p>
      {msg && <p className="text-xs text-ok">{msg}</p>}
    </div>
  );
}
