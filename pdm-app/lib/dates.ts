// Toutes les dates sont stockées en chaînes locales "YYYY-MM-DD" pour éviter les décalages de fuseau.

export function pad(n: number) {
  return n.toString().padStart(2, "0");
}

export function toDayString(d: Date = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(day: string, n: number) {
  const d = parseDay(day);
  d.setDate(d.getDate() + n);
  return toDayString(d);
}

export function nowTime(d: Date = new Date()) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 1 = lundi … 7 = dimanche */
export function isoDayOfWeek(day: string | Date) {
  const d = typeof day === "string" ? parseDay(day) : day;
  return ((d.getDay() + 6) % 7) + 1;
}

export function startOfWeek(day: string) {
  return addDays(day, 1 - isoDayOfWeek(day));
}

export function daysBetween(a: string, b: string) {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);
}

export function timeToMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
export const DAY_SHORT = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export function formatDayLong(day: string) {
  return parseDay(day).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

export function formatDayShort(day: string) {
  return parseDay(day).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function isValidDay(s: string | undefined | null): s is string {
  return !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
}
