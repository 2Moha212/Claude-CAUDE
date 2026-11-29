"use client";

import { add, all, notify, remove } from "./idb";
import type { NewRow } from "./types";

// Emploi du temps KEDGE — Audit Expertise (relevé du 30/11/2026 au 15/01/2027).
// [date, début, fin, intitulé, type, lieu]
type Row = [string, string, string, string, "cours" | "examen", string];

const C = "cours" as const;
const E = "examen" as const;

export const TIMETABLE: Row[] = [
  // Semaine du 30 novembre
  ["2026-11-30", "08:30", "11:45", "Comptabilité générale", C, "Salle 1216 · À distance"],
  ["2026-11-30", "12:45", "16:00", "La valeur, le rendement et le risque", C, "Salle 216"],
  ["2026-12-01", "08:30", "11:45", "Contrôle de gestion sociale", C, "Amphi 700"],
  ["2026-12-01", "12:45", "16:00", "Comptabilisation des fusions et assimilées", C, "Amphi 700"],
  ["2026-12-01", "16:15", "19:30", "Comptabilité générale", C, "À distance"],
  ["2026-12-02", "08:30", "11:45", "Droit des contrats et droit pénal", C, "Amphi 1160"],
  ["2026-12-02", "12:45", "16:00", "Droit des contrats et droit pénal", C, "Amphi 1160"],
  ["2026-12-03", "08:30", "11:45", "Comptabilité générale", C, "À distance"],
  ["2026-12-03", "12:45", "16:00", "Comptabilité générale", C, "À distance"],
  ["2026-12-03", "16:15", "19:30", "Comptabilisation des fusions et assimilées", C, "Amphi 1148"],
  ["2026-12-04", "12:45", "16:00", "Audit & sécurité des SI", C, "Salle 1609"],
  ["2026-12-04", "16:15", "19:30", "Gouvernance des SI", C, "Amphi 1128"],
  ["2026-12-05", "08:30", "11:45", "Contrôle de gestion sociale", C, "Amphi 302"],
  ["2026-12-05", "12:45", "16:00", "Comptabilisation des fusions et assimilées", C, "Amphi 1148"],
  // Semaine du 7 décembre
  ["2026-12-08", "16:30", "19:30", "Audit & sécurité des SI", E, "Amphi 1159 · Salle 1101"],
  ["2026-12-09", "08:00", "11:00", "Méthodologie de l'audit financier", E, "Amphi 1154 · Salle 1102"],
  ["2026-12-11", "12:30", "15:30", "Droit des contrats et droit pénal", E, "Amphi 1153 · Salle 1112"],
  ["2026-12-11", "16:15", "19:30", "Gouvernance des SI", C, "Amphi 1128"],
  ["2026-12-12", "14:00", "17:00", "Stratégie", E, "Amphis 1132, 1140, 1141, 304, 318, 320 · Salle 102 (BOD)"],
  // Semaine du 14 décembre
  ["2026-12-15", "12:30", "15:30", "Comptabilisation des fusions et assimilées", E, "Amphi 1154 · Salle 1105"],
  ["2026-12-17", "08:00", "11:00", "La valeur, le rendement et le risque", E, "Amphi 302 · Salle 223"],
  ["2026-12-17", "13:00", "16:00", "Contrôle de gestion sociale", E, "Amphi 1147 · Salle 1104"],
  ["2026-12-18", "12:30", "15:30", "Gouvernance des SI", E, "Amphi 1153 · Salle 1112"],
  // Semaine du 4 janvier
  ["2027-01-04", "08:30", "11:45", "Modèles organisationnels et contrôle de gestion", C, "Salle 216"],
  ["2027-01-05", "08:30", "11:45", "Évaluation de l'entreprise", C, "Salle 216"],
  ["2027-01-07", "13:00", "16:00", "Comptabilité générale", E, "Amphi 316 · Salle 315"],
  ["2027-01-08", "08:30", "11:45", "Évaluation de l'entreprise", C, "Salle 216"],
  // Semaine du 11 janvier
  ["2027-01-11", "08:30", "11:45", "Ingénierie financière", C, "Salle 216"],
  ["2027-01-11", "12:45", "16:00", "Modèles organisationnels et contrôle de gestion", C, "Salle 216"],
  ["2027-01-12", "12:45", "16:00", "Qualité et performance des SI", C, "Salle 216"],
  ["2027-01-13", "08:30", "11:45", "Évaluation de l'entreprise", C, "Salle 216"],
  ["2027-01-13", "12:45", "16:00", "Contrôle de gestion et management de la performance", C, "Salle 216"],
  ["2027-01-13", "16:15", "19:30", "Contrôle de gestion et management de la performance", C, "Salle 216"],
  ["2027-01-15", "08:30", "11:45", "Ingénierie financière", C, "Salle 216"],
];

export const TIMETABLE_SOURCE = "kedge-2026-11";

export function timetableRows(): NewRow<"events">[] {
  return TIMETABLE.map(([date, startTime, endTime, title, type, location]) => ({
    title,
    type,
    dayOfWeek: null,
    date,
    startTime,
    endTime,
    location,
    notes: type === "examen" ? "Examen surveillé" : null,
    templateId: null,
    source: TIMETABLE_SOURCE,
  }));
}

/** Version de l'emploi du temps déjà chargée sur cet appareil (null si jamais chargé). */
export async function loadedTimetable(): Promise<string | null> {
  return (await all("events")).find((e) => e.source?.startsWith("kedge"))?.source ?? null;
}

/**
 * Remplace les cours (ceux de démo et une éventuelle version précédente de l'emploi du temps)
 * par l'emploi du temps KEDGE. Muscu, foot, rappels repas et créneaux perso sont conservés.
 */
export async function applyTimetable() {
  const events = await all("events");
  for (const e of events) {
    const imported = e.source?.startsWith("kedge");
    const demoCourse = (e.type === "cours" || e.type === "examen") && !e.source && e.dayOfWeek !== null;
    if (imported || demoCourse) await remove("events", e.id);
  }
  for (const row of timetableRows()) await add("events", row);
  notify();
  return TIMETABLE.length;
}
