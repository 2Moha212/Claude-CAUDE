import { addDays, isoDayOfWeek, pad, toDayString } from "./dates";
import type { Todo } from "./types";

// Lecture d'une phrase de rappel en français : « lundi rdv à 10h20 préfecture, prévenir 1h avant ».

const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const MONTHS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

export interface ParsedReminder {
  title: string;
  date: string | null;
  time: string | null;
  remindMin: number | null;
}

export function parseReminder(input: string, today = toDayString()): ParsedReminder {
  let text = ` ${input.trim()} `;
  const n = () => norm(text);
  const cut = (re: RegExp) => {
    const m = n().match(re);
    if (m && m.index !== undefined) text = text.slice(0, m.index) + " " + text.slice(m.index + m[0].length);
    return m;
  };

  // Rappel : « prévenir 1h avant », « rappel 30 min avant », « 2 h avant »
  let remindMin: number | null = null;
  const r = cut(/[,;]?\s*(?:me\s+)?(?:previens?(?:-moi)?|prevenir|rappel(?:le)?(?:-moi)?|notif(?:ication)?)?\s*(\d+)\s*(h|heures?|min(?:utes?)?)\s*(?:a l'avance|avant)/);
  if (r) remindMin = Number(r[1]) * (r[2].startsWith("h") ? 60 : 1);
  else if (cut(/[,;]?\s*(?:previens?(?:-moi)?|prevenir|rappel(?:le)?(?:-moi)?)\s*(?:la )?veille/)) remindMin = 24 * 60;

  // Heure : « à 10h20 », « 10:20 », « 9h »
  let time: string | null = null;
  const t = cut(/\s(?:a\s+)?(\d{1,2})\s*(?:h|:)\s*(\d{2})?\b/);
  if (t) time = `${pad(Math.min(23, Number(t[1])))}:${pad(Number(t[2] ?? 0))}`;

  // Date
  let date: string | null = null;
  let m: RegExpMatchArray | null;
  if ((m = cut(/\s(?:le\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
    const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : Number(today.slice(0, 4));
    date = `${y}-${pad(Number(m[2]))}-${pad(Number(m[1]))}`;
    if (!m[3] && date < today) date = `${y + 1}${date.slice(4)}`;
  } else if ((m = cut(new RegExp(`\\s(?:le\\s+)?(\\d{1,2})\\s+(${MONTHS.join("|")})\\b`)))) {
    const y = Number(today.slice(0, 4));
    date = `${y}-${pad(MONTHS.indexOf(m[2]) + 1)}-${pad(Number(m[1]))}`;
    if (date < today) date = `${y + 1}${date.slice(4)}`;
  } else if (cut(/\saujourd'?hui\b/)) date = today;
  else if (cut(/\sapres[- ]demain\b/)) date = addDays(today, 2);
  else if (cut(/\sdemain\b/)) date = addDays(today, 1);
  else if ((m = cut(new RegExp(`\\s(?:ce\\s+|le\\s+)?(${DAYS.join("|")})(?:\\s+prochain)?\\b`)))) {
    const target = DAYS.indexOf(m[1]) + 1;
    let diff = (target - isoDayOfWeek(today) + 7) % 7;
    if (diff === 0) diff = 7; // « lundi » dit un lundi = lundi prochain
    date = addDays(today, diff);
  }
  if (time && !date) date = today;
  if (date && time && remindMin === null) remindMin = 60; // par défaut : 1 h avant

  const title = text
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .replace(/\s+(a|à|le|au)$/i, "");
  return { title: title ? title.charAt(0).toUpperCase() + title.slice(1) : "Rappel", date, time, remindMin };
}

export function todoStart(t: Pick<Todo, "date" | "time">): Date | null {
  if (!t.date || !t.time) return null;
  const [y, mo, d] = t.date.split("-").map(Number);
  const [h, mi] = t.time.split(":").map(Number);
  return new Date(y, mo - 1, d, h, mi);
}

export function formatRemind(min: number | null) {
  if (!min) return "pas de rappel";
  if (min % (24 * 60) === 0) return min === 1440 ? "la veille" : `${min / 1440} j avant`;
  if (min % 60 === 0) return `${min / 60} h avant`;
  return `${min} min avant`;
}

/** Fichier calendrier (.ics) avec alarme : le calendrier du téléphone prévient, même app fermée. */
export function todoIcs(t: Todo): string {
  const start = todoStart(t);
  if (!start) throw new Error("Date et heure nécessaires");
  const end = new Date(start.getTime() + 60 * 60_000);
  const f = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PDM Tracker//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:pdm-todo-${t.id}-${t.createdAt}@pdm-tracker`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(start)}`,
    `DTEND:${f(end)}`,
    `SUMMARY:${esc(t.title)}`,
    ...(t.notes ? [`DESCRIPTION:${esc(t.notes)}`] : []),
    ...(t.remindMin
      ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(t.title)}`, `TRIGGER:-PT${t.remindMin}M`, "END:VALARM"]
      : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

export function downloadIcs(t: Todo) {
  const blob = new Blob([todoIcs(t)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${t.title.replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 40) || "rappel"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const todayString = () => toDayString();
