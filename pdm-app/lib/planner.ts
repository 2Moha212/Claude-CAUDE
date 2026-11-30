"use client";

import { add, all, get, notify, put, remove } from "./idb";
import { addDays, isoDayOfWeek, pad, timeToMinutes, toDayString } from "./dates";
import type { NewRow, ScheduleEvent } from "./types";
import { isMovableSport } from "./events";

// Organise automatiquement les séances de sport et les révisions autour de l'emploi du temps (cours + examens datés).

export const COMMUTE_MIN = 30; // trajet domicile ↔ école, aller comme retour
export const GYM_COMMUTE_MIN = 30; // trajet domicile ↔ salle de sport, aller comme retour
export const PLAN_SOURCE = "plan";
/** À incrémenter quand les règles changent : l'app propose alors de recalculer le planning. */
export const PLAN_VERSION = 3;
const DAY_START = 7 * 60;
const DAY_END = 22 * 60 + 15; // rien ne finit après 22:15
const BUFFER = 15; // douche, transition
const REVISION_MIN = 90;
const DAYS_OFF = ["12-24", "12-25", "12-31", "01-01"]; // pas de révisions ces jours-là

type Slot = { start: number; end: number };

const hm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const isSchool = (e: ScheduleEvent) => e.type === "cours" || e.type === "examen";
const isRemote = (e: ScheduleEvent) => !!e.location && /^\s*à distance\s*$/i.test(e.location);
/** Sortie à la salle de sport : muscu, ou créneau situé « Salle de sport ». */
const isCardio = (e: ScheduleEvent) => e.type === "autre" && isMovableSport(e);
const isGym = (g: ScheduleEvent[]) => g.some((e) => e.type === "muscu" || /salle de sport/i.test(e.location ?? ""));
const free = (busy: Slot[], s: number, e: number, buffer = BUFFER) => busy.every((b) => e + buffer <= b.start || s >= b.end + buffer);

/** Créneau libre le plus proche de l'heure souhaitée (pas de 15 min). */
function findSlot(busy: Slot[], duration: number, preferred: number, earliest: number, latest = DAY_END, buffer = BUFFER): number | null {
  let best: { start: number; score: number } | null = null;
  const first = Math.ceil(earliest / 15) * 15;
  for (let s = first; s + duration <= latest; s += 15) {
    if (!free(busy, s, s + duration, buffer)) continue;
    const score = Math.abs(s - preferred) + (s < 9 * 60 ? 60 : 0); // on évite de se lever trop tôt
    if (!best || score < best.score) best = { start: s, score };
  }
  return best?.start ?? null;
}

export interface PlanSummary {
  from: string;
  to: string;
  moved: number;
  postponed: number;
  cardioMerged: number;
  skipped: { date: string; title: string }[];
  revisions: number;
  revisionMinutes: number;
  trips: number;
}

/**
 * Recalcule le planning à partir d'aujourd'hui jusqu'à la fin de l'emploi du temps :
 * trajets autour des cours en présentiel, séances (modèle = créneaux récurrents de sport) décalées sur des créneaux libres,
 * puis blocs de révision avant chaque partiel. Les jours couverts, les créneaux sportifs récurrents sont masqués.
 */
export async function generatePlan(): Promise<PlanSummary | null> {
  const events = await all("events");
  const dated = events.filter((e) => e.date && isSchool(e));
  if (dated.length === 0) return null;

  const today = toDayString();
  const now = new Date();
  const nowMin = Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 15) * 15;
  const lastSchool = dated.map((e) => e.date!).sort().at(-1)!;
  const from = today;
  const to = addDays(lastSchool, 7 - isoDayOfWeek(lastSchool)); // jusqu'au dimanche de la dernière semaine
  if (to < from) return null;

  // Anciennes propositions (à partir d'aujourd'hui) supprimées, le passé est conservé.
  for (const e of events) if (e.source === PLAN_SOURCE && e.date && e.date >= from) await remove("events", e.id);

  const pattern = events.filter((e) => e.date === null && e.dayOfWeek !== null && isMovableSport(e) && e.source !== PLAN_SOURCE);
  const meals = events.filter((e) => e.date === null && e.type === "repas");
  const exams = dated.filter((e) => e.type === "examen").sort((a, b) => (a.date! + a.startTime).localeCompare(b.date! + b.startTime));
  const revisionCount = new Map<string, number>();
  const carry: { group: ScheduleEvent[]; from: string }[] = [];
  const pendingCardio: { e: ScheduleEvent; from: string }[] = [];

  const summary: PlanSummary = { from, to, moved: 0, postponed: 0, cardioMerged: 0, skipped: [], revisions: 0, revisionMinutes: 0, trips: 0 };
  const rows: NewRow<"events">[] = [];
  const push = (r: Omit<NewRow<"events">, "source" | "dayOfWeek" | "templateId"> & { templateId?: number | null }) =>
    rows.push({ dayOfWeek: null, templateId: null, source: PLAN_SOURCE, ...r });

  for (let day = from; day <= to; day = addDays(day, 1)) {
    const dow = isoDayOfWeek(day);
    const school = dated.filter((e) => e.date === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
    const busy: Slot[] = school.map((e) => ({ start: timeToMinutes(e.startTime), end: timeToMinutes(e.endTime) }));

    // 1. Trajets : on est à l'école du premier au dernier cours en présentiel. Un cours « À distance » collé
    //    à ces cours (moins d'un aller-retour d'écart) se suit sur place.
    const inPerson = school.filter((e) => !isRemote(e));
    if (inPerson.length) {
      let leave = Math.min(...inPerson.map((e) => timeToMinutes(e.startTime)));
      let back = Math.max(...inPerson.map((e) => timeToMinutes(e.endTime)));
      for (let changed = true; changed; ) {
        changed = false;
        for (const r of school.filter(isRemote)) {
          const rs = timeToMinutes(r.startTime);
          const re = timeToMinutes(r.endTime);
          if (rs >= back && rs - back < 2 * COMMUTE_MIN) (back = re), (changed = true);
          if (re <= leave && leave - re < 2 * COMMUTE_MIN) (leave = rs), (changed = true);
        }
      }
      leave -= COMMUTE_MIN;
      busy.push({ start: leave, end: back + COMMUTE_MIN });
      push({ title: "Trajet → école", type: "trajet", date: day, startTime: hm(leave), endTime: hm(leave + COMMUTE_MIN), location: null, notes: null });
      push({ title: "Trajet → maison", type: "trajet", date: day, startTime: hm(back), endTime: hm(back + COMMUTE_MIN), location: null, notes: null });
      summary.trips += 2;
    }

    // Repas (sauf s'ils tombent pendant les cours) : le dîner et le déjeuner restent protégés.
    const mealSlots: Slot[] = [];
    for (const m of meals.filter((m) => m.dayOfWeek === dow && !m.title.toLowerCase().includes("collation"))) {
      const slot = { start: timeToMinutes(m.startTime), end: timeToMinutes(m.endTime) };
      if (free(busy, slot.start, slot.end, 0)) busy.push(slot), mealSlots.push(slot);
    }

    // Jour d'examen : pas de sport avant la fin de l'épreuve (+ retour).
    const lastExamEnd = Math.max(0, ...school.filter((e) => e.type === "examen").map((e) => timeToMinutes(e.endTime) + (isRemote(e) ? 0 : COMMUTE_MIN)));

    // 2. Sport : mêmes séances que d'habitude, regroupées par sortie (ex. muscu + marche à la salle),
    //    avec le trajet maison ↔ salle, décalées sur le créneau libre le plus proche.
    const earliest = Math.max(DAY_START, lastExamEnd, day === today ? nowMin : 0);
    const groups: ScheduleEvent[][] = [];
    // Séances changées à la main ce jour-là (« Changer ») : la séance d'origine n'est pas replacée, la nouvelle compte comme occupée.
    for (const o of events.filter((x) => x.source === "override" && x.date === day)) busy.push({ start: timeToMinutes(o.startTime), end: timeToMinutes(o.endTime) });
    for (const s of pattern.filter((e) => e.dayOfWeek === dow && !(e.skipDates ?? []).includes(day)).sort((a, b) => a.startTime.localeCompare(b.startTime))) {
      const g = groups.at(-1);
      const last = g?.at(-1);
      if (g && last && last.endTime === s.startTime && (last.location ?? "") === (s.location ?? "")) g.push(s);
      else groups.push([s]);
    }
    let muscuToday = false;
    const notesFor = new Map<ScheduleEvent, string>();
    const placeGroup = (g: ScheduleEvent[], preferredStart: number, note?: string): boolean => {
      const dur = g.reduce((a, e) => a + timeToMinutes(e.endTime) - timeToMinutes(e.startTime), 0);
      const commute = isGym(g) ? GYM_COMMUTE_MIN : 0;
      const total = commute + dur + commute;
      let at: number | null = null;
      // Foot seul : horaire fixe (avec les potes) si libre, repas mis à part.
      if (g.length === 1 && g[0].type === "foot" && preferredStart >= earliest && free(busy.filter((b) => !mealSlots.includes(b)), preferredStart, preferredStart + dur)) at = preferredStart;
      else at = findSlot(busy, total, preferredStart - commute, earliest);
      if (at === null) return false;
      busy.push({ start: at, end: at + total });
      let t = at;
      if (commute) {
        push({ title: "Trajet → salle", type: "trajet", date: day, startTime: hm(t), endTime: hm(t + commute), location: null, notes: null });
        t += commute;
        summary.trips++;
      }
      for (const e of g) {
        const d = timeToMinutes(e.endTime) - timeToMinutes(e.startTime);
        const moved = t !== timeToMinutes(e.startTime);
        if (moved) summary.moved++;
        push({
          title: e.title,
          type: e.type,
          date: day,
          startTime: hm(t),
          endTime: hm(t + d),
          location: e.location,
          notes: notesFor.get(e) ?? note ?? (moved ? `Décalée (d'habitude ${e.startTime})` : e.notes),
          templateId: e.templateId,
        });
        if (e.type === "muscu") muscuToday = true;
        t += d;
      }
      if (commute) {
        push({ title: "Trajet → maison", type: "trajet", date: day, startTime: hm(t), endTime: hm(t + commute), location: null, notes: null });
        summary.trips++;
      }
      return true;
    };

    /** Muscu + cardio en attente dans la même sortie si possible, sinon muscu seule. */
    const placeMuscu = (g: ScheduleEvent[], preferredStart: number, note?: string): boolean => {
      const muscu = g.filter((e) => !isCardio(e));
      const ownCardio = g.filter(isCardio);
      const waiting = ownCardio.length === 0 ? pendingCardio[0] : undefined;
      if (waiting) {
        const label = new Date(waiting.from + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" });
        if (waiting.from !== day) notesFor.set(waiting.e, `Faite après la muscu (prévue seule le ${label})`);
        if (placeGroup([...muscu, waiting.e], preferredStart, note)) {
          pendingCardio.shift();
          summary.cardioMerged++;
          return true;
        }
        notesFor.delete(waiting.e);
      }
      if (placeGroup(g, preferredStart, note)) return true;
      // Pas de place avec le cardio : on garde la muscu, le cardio attend la prochaine séance.
      if (ownCardio.length && placeGroup(muscu, preferredStart, note)) {
        pendingCardio.push(...ownCardio.map((e) => ({ e, from: day })));
        return true;
      }
      return false;
    };

    // Cardio prévu seul à la salle (ex. marche du dimanche) : pas de trajet pour 20 min, il attend une séance de muscu.
    for (const g of groups.filter((g) => isGym(g) && g.every(isCardio))) pendingCardio.push(...g.map((e) => ({ e, from: day })));

    for (const g of groups) {
      if (isGym(g) && g.every(isCardio)) continue;
      const hasMuscu = g.some((e) => e.type === "muscu");
      if (hasMuscu ? placeMuscu(g, timeToMinutes(g[0].startTime)) : placeGroup(g, timeToMinutes(g[0].startTime))) continue;
      // Pas de place : la muscu est reportée (lendemain ou surlendemain), son cardio attend, le reste (foot) est sauté.
      if (hasMuscu) {
        carry.push({ group: g.filter((e) => !isCardio(e)), from: day });
        pendingCardio.push(...g.filter(isCardio).map((e) => ({ e, from: day })));
      } else summary.skipped.push({ date: day, title: g[0].title });
    }
    // Séances reportées des jours précédents, s'il n'y a pas déjà de muscu aujourd'hui.
    for (const c of [...carry]) {
      if (c.from === day) continue;
      const label = new Date(c.from + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" });
      if (!muscuToday && placeMuscu(c.group, 18 * 60, `Reportée du ${label} (journée trop chargée)`)) {
        carry.splice(carry.indexOf(c), 1);
        summary.postponed++;
      } else if (dayGap(c.from, day) >= 2) {
        carry.splice(carry.indexOf(c), 1);
        summary.skipped.push({ date: c.from, title: c.group[0].title });
      }
    }
    // Cardio en attente depuis plus de 3 jours : abandonné (pas de trajet pour lui seul).
    while (pendingCardio.length && dayGap(pendingCardio[0].from, day) >= 3) pendingCardio.shift();

    // 3. Révisions : partiels dans les 3 semaines à venir, en priorité le plus proche et le moins révisé.
    const mmdd = day.slice(5);
    const upcoming = exams.filter((x) => x.date! >= day && x.date! <= addDays(day, 21));
    if (upcoming.length === 0 || DAYS_OFF.includes(mmdd)) continue;
    const schoolMinutes = school.reduce((a, e) => a + timeToMinutes(e.endTime) - timeToMinutes(e.startTime), 0);
    const nearest = Math.min(...upcoming.map((x) => dayGap(day, x.date!)));
    const blocks = schoolMinutes === 0 ? (nearest <= 7 ? 3 : 2) : schoolMinutes <= 240 ? 2 : 1;
    const prefs = schoolMinutes === 0 ? [9 * 60 + 30, 14 * 60, 16 * 60 + 30] : [17 * 60, 20 * 60 + 45, 14 * 60];
    for (let i = 0; i < blocks; i++) {
      // Sujet : examen à venir avec le meilleur compromis proximité / blocs déjà faits.
      const candidates = upcoming.filter((x) => x.date! > day || (x.date === day && timeToMinutes(x.startTime) >= DAY_START + REVISION_MIN));
      if (candidates.length === 0) break;
      const subject = candidates
        .map((x) => ({ x, score: dayGap(day, x.date!) + (revisionCount.get(x.title) ?? 0) * 1.5 }))
        .sort((a, b) => a.score - b.score)[0].x;
      const latest = subject.date === day ? timeToMinutes(subject.startTime) - 30 : DAY_END;
      const start = findSlot(busy, REVISION_MIN, prefs[i % prefs.length], Math.max(8 * 60, day === today ? nowMin : 0), latest);
      if (start === null) break;
      busy.push({ start, end: start + REVISION_MIN });
      revisionCount.set(subject.title, (revisionCount.get(subject.title) ?? 0) + 1);
      push({
        title: `Révisions : ${subject.title}`,
        type: "revision",
        date: day,
        startTime: hm(start),
        endTime: hm(start + REVISION_MIN),
        location: null,
        notes: `Partiel ${subject.date === day ? "aujourd'hui" : `le ${new Date(subject.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" })}`} à ${subject.startTime}`,
      });
      summary.revisions++;
      summary.revisionMinutes += REVISION_MIN;
    }
  }

  for (const r of rows) await add("events", r);
  const profile = await get("profile", 1);
  if (profile) await put("profile", { ...profile, planFrom: from, planTo: to, planBuiltFor: `${dated.find((e) => e.source)?.source ?? "manuel"}#${PLAN_VERSION}` });
  notify();
  return summary;
}

function dayGap(a: string, b: string) {
  return Math.round((new Date(b + "T12:00").getTime() - new Date(a + "T12:00").getTime()) / 86_400_000);
}

/** Supprime le planning automatique : les séances récurrentes habituelles reprennent. */
export async function clearPlan() {
  for (const e of await all("events")) if (e.source === PLAN_SOURCE) await remove("events", e.id);
  const profile = await get("profile", 1);
  if (profile) await put("profile", { ...profile, planFrom: null, planTo: null, planBuiltFor: null });
  notify();
}
