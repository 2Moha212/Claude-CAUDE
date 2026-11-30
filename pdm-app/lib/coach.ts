"use client";

import { all } from "./idb";
import { activeProvider } from "./aiKey";
import { getBudget, getDaySummary, getEventsForDay } from "./data";
import { addDays, formatDayLong, nowTime, toDayString } from "./dates";
import { MEAL_TYPES } from "./nutrition";
import { durationMin, fmtDuration, stats as sleepStats } from "./sleep";
import { VisionError } from "./mealPrompt";
import { waterForDay, waterGoal } from "./water";
import { checksFor } from "./checks";

export interface CoachMsg {
  role: "user" | "assistant";
  text: string;
}

/** Tout ce que le coach doit savoir de la journée, en texte compact. */
export async function buildContext(forDay?: string): Promise<string> {
  const today = forDay ?? toDayString();
  const [day, budget, eventsToday, eventsTomorrow, pantry, sleep, workouts, weights] = await Promise.all([
    getDaySummary(today),
    getBudget(today),
    getEventsForDay(today),
    getEventsForDay(addDays(today, 1)),
    all("pantry"),
    all("sleep"),
    all("workouts"),
    all("weightLogs"),
  ]);
  const { profile, targets, eaten, left, entries, activities } = day;
  const r = Math.round;
  const meals = Object.entries(MEAL_TYPES)
    .map(([k, label]) => {
      const items = entries.filter((e) => e.mealType === k);
      return items.length ? `${label} : ${items.map((e) => `${e.name} ${r(e.grams)} g`).join(", ")}` : null;
    })
    .filter(Boolean);
  const sched = (list: typeof eventsToday) =>
    list
      .filter((e) => e.type !== "repas" && e.type !== "trajet")
      .map((e) => `${e.startTime}-${e.endTime} ${e.title}${e.type === "examen" ? " (EXAMEN)" : ""}`)
      .join(" ; ") || "rien";
  const lastSleep = sleep.filter((l) => l.kind !== "sieste").sort((a, b) => b.date.localeCompare(a.date))[0];
  const napsToday = sleep.filter((l) => l.kind === "sieste" && l.date === today);
  const ss = sleepStats(sleep, profile.sleepTargetH ?? 8);
  const recentW = workouts.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map((w) => `${w.date} ${w.name}`);
  const wl = weights.sort((a, b) => a.date.localeCompare(b.date));
  const stock = pantry.filter((p) => p.quantity > 0).map((p) => `${p.name} (${r(p.quantity)} ${p.unit === "piece" ? "pc" : p.unit})`);

  return [
    forDay && forDay !== toDayString() ? `Journée analysée : ${formatDayLong(today)} (journée passée, terminée).` : `Date et heure : ${formatDayLong(today)}, ${nowTime()}.`,
    `Profil : ${profile.sex === "F" ? "femme" : "homme"}, ${profile.age} ans, ${profile.heightCm} cm, ${profile.weightKg} kg. Objectif : prise de masse propre (+${profile.surplus} kcal), limiter le gras (poignées d'amour). Muscu presque tous les jours + foot.`,
    `Objectifs du jour : ${targets.kcal} kcal, P ${targets.protein} g, G ${targets.carbs} g, L ${targets.fat} g.`,
    `Déjà mangé : ${r(eaten.kcal)} kcal, P ${r(eaten.protein)} g, G ${r(eaten.carbs)} g, L ${r(eaten.fat)} g. Il reste ${r(left.kcal)} kcal, P ${r(left.protein)} g, G ${r(left.carbs)} g, L ${r(left.fat)} g.`,
    `Repas notés aujourd'hui : ${meals.length ? meals.join(" | ") : "aucun"}.`,
    `Sport aujourd'hui (fait) : ${activities.length ? activities.map((a) => `${a.type} ${a.durationMin} min`).join(", ") : "aucun cardio noté"} ; dernières séances muscu : ${recentW.join(", ") || "aucune"}.`,
    `Planning aujourd'hui : ${sched(eventsToday)}. Demain : ${sched(eventsTomorrow)}.`,
    `Sommeil : dernière nuit ${lastSleep ? `${fmtDuration(durationMin(lastSleep))} (${lastSleep.bedAt.slice(11)} → ${lastSleep.wakeAt.slice(11)})` : "non notée"} ; moyenne 7 nuits ${ss.nights ? fmtDuration(r(ss.avg)) : "inconnue"}, objectif ${profile.sleepTargetH ?? 8} h. Siestes aujourd'hui : ${napsToday.length ? napsToday.map((n) => `${n.bedAt.slice(11)} (${durationMin(n)} min)`).join(", ") : "aucune"}.`,
    `Poids : ${wl.length ? wl.slice(-4).map((w) => `${w.date} ${w.weightKg} kg`).join(", ") : "pas de pesée"}.`,
    `Frigo / placards : ${stock.join(", ") || "vide"}.`,
    `Séances prévues cochées : ${(await checksFor(today)).map((c) => `${c.title} ${c.status === "fait" ? "faite" : `pas faite${c.reason ? ` (${c.reason})` : ""}`}`).join(", ") || "rien de coché"}.`,
    `Eau bue aujourd'hui : ${(await waterForDay(today)).total} ml sur un objectif de ${waterGoal(profile)} ml.`,
    `Budget courses : ${r(budget.status.remaining)} € restants sur ${budget.status.budget} € (${profile.budgetPeriod === "week" ? "semaine" : "mois"}).`,
  ].join("\n");
}

const SYSTEM = `Tu es le coach personnel de l'utilisateur dans son app de suivi (nutrition, prise de masse, sport, sommeil, études).
Réponds en français, en le tutoyant, de façon concrète et courte : 3 à 8 lignes, avec des chiffres tirés de son contexte (calories et protéines restantes, ce qu'il a déjà mangé, son frigo, sa séance, son sommeil, son planning).
Quand il hésite entre deux options, tranche clairement puis explique en une ou deux raisons, et propose une quantité précise (ex. « 120 g de pâtes crues + 150 g de poulet »).
Privilégie ce qu'il a dans son frigo. Objectif : prendre du muscle en limitant le gras (petit surplus, protéines ~2 g/kg).
Tu peux utiliser des listes à puces courtes et du **gras** pour l'essentiel. Pas de diagnostic médical : renvoie vers un professionnel si la question est médicale.

Contexte actuel de l'utilisateur :
`;

export async function askCoach(history: CoachMsg[], day?: string): Promise<{ text: string; provider: string }> {
  const ai = activeProvider();
  if (!ai) throw new VisionError("Le coach a besoin de Gemini (gratuit) : active-le dans Profil → Analyse photo.");
  const system = SYSTEM + (await buildContext(day));
  const recent = history.slice(-12); // garde la conversation légère
  if (ai.provider === "gemini") {
    const { geminiChat } = await import("./visionGemini");
    return { text: (await geminiChat(ai.key, system, recent)).trim(), provider: "Gemini" };
  }
  const { claudeChat } = await import("./vision");
  return { text: await claudeChat(ai.key, system, recent), provider: "Claude" };
}
