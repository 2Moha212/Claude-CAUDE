"use client";

import { all } from "./idb";
import { getDaySummary, getEventsForDay } from "./data";
import { toDayString } from "./dates";
import { durationMin, fmtDuration } from "./sleep";
import { expectedNow, fmtL, waterForDay, waterGoal } from "./water";
import { checksFor } from "./checks";

// Bilan d'une journée : sommeil, nourriture, eau, sport → note 🟢🟡🔴, avis et conseils (calcul local, gratuit).

export type Grade = 3 | 2 | 1 | null; // 3 = bien, 2 = moyen, 1 = à revoir, null = pas de données

export interface RecapPart {
  key: "sommeil" | "nourriture" | "eau" | "sport";
  label: string;
  icon: string;
  grade: Grade;
  verdict: string;
  detail: string;
  tip?: string;
}

export interface Recap {
  day: string;
  inProgress: boolean;
  parts: RecapPart[];
  overall: { grade: Grade; title: string; emoji: string };
  tips: string[];
}

const r = Math.round;

export async function computeRecap(day: string): Promise<Recap> {
  const today = toDayString();
  const now = new Date();
  const inProgress = day === today && now.getHours() < 21; // la journée n'est pas finie
  const [summary, sleepLogs, workouts, sets, water, events, checks] = await Promise.all([
    getDaySummary(day),
    all("sleep"),
    all("workouts"),
    all("sets"),
    waterForDay(day),
    getEventsForDay(day),
    checksFor(day),
  ]);
  const { profile, targets, eaten, activities } = summary;
  const parts: RecapPart[] = [];

  // ---------- Sommeil ----------
  const targetMin = (profile.sleepTargetH ?? 8) * 60;
  const night = sleepLogs.find((l) => l.date === day && l.kind !== "sieste");
  const naps = sleepLogs.filter((l) => l.date === day && l.kind === "sieste");
  const napMin = naps.reduce((a, l) => a + durationMin(l), 0);
  if (!night) {
    parts.push({ key: "sommeil", label: "Sommeil", icon: "😴", grade: null, verdict: "Nuit non notée", detail: napMin ? `Sieste : ${fmtDuration(napMin)}` : "Note ta nuit (Sport → Sommeil) pour avoir un avis." });
  } else {
    const m = durationMin(night);
    const total = m + napMin;
    const grade: Grade = total >= targetMin - 20 ? 3 : total >= targetMin - 80 ? 2 : 1;
    parts.push({
      key: "sommeil",
      label: "Sommeil",
      icon: "😴",
      grade,
      verdict: grade === 3 ? "Bien reposé" : grade === 2 ? "Un peu court" : "Nuit trop courte",
      detail: `${fmtDuration(m)} (${night.bedAt.slice(11)} → ${night.wakeAt.slice(11)})${napMin ? ` + sieste ${fmtDuration(napMin)}` : ""} · objectif ${fmtDuration(targetMin)}`,
      tip:
        grade === 3
          ? undefined
          : `Couche-toi ${fmtDuration(Math.max(15, targetMin - total))} plus tôt ce soir${napMin ? "" : " ou fais une sieste de 20 min demain après-midi"} : c'est la nuit que le muscle se construit.`,
    });
  }

  // ---------- Nourriture ----------
  if (eaten.kcal < 50) {
    parts.push({ key: "nourriture", label: "Nourriture", icon: "🍽️", grade: null, verdict: "Rien de noté", detail: "Note tes repas (photo, chat ou ajout manuel) pour avoir un avis." });
  } else {
    const ratio = eaten.kcal / targets.kcal;
    const protRatio = eaten.protein / targets.protein;
    let grade: Grade;
    let verdict: string;
    let tip: string | undefined;
    if (inProgress) {
      grade = protRatio >= 0.9 || ratio <= 1.1 ? (ratio > 1.1 ? 2 : 3) : 2;
      verdict = ratio > 1.1 ? "Déjà au-dessus de l'objectif" : `En cours : encore ${r(targets.kcal - eaten.kcal)} kcal`;
      tip = protRatio < 0.9 ? `Il te reste ${r(targets.protein - eaten.protein)} g de protéines à caser (skyr, poulet, œufs, whey).` : undefined;
      if (ratio > 1.1) tip = "Pour le reste de la journée : légumes, skyr ou fromage blanc 0 %, rien de gras.";
    } else if (ratio >= 0.9 && ratio <= 1.1 && protRatio >= 0.9) {
      grade = 3;
      verdict = "Pile dans l'objectif";
    } else if (ratio < 0.9) {
      grade = ratio >= 0.8 ? 2 : 1;
      verdict = "Pas assez mangé pour prendre de la masse";
      tip =
        ratio < 0.6
          ? `Il manque ${r(targets.kcal - eaten.kcal)} kcal : tu as peut-être oublié de noter des repas. Sinon, ajoute un vrai repas + une collation (ex. shake whey + flocons + banane ≈ 450 kcal).`
          : `Il manquait ${r(targets.kcal - eaten.kcal)} kcal : ajoute une collation (ex. shake whey + flocons + banane ≈ 450 kcal).`;
    } else if (ratio > 1.1) {
      grade = ratio <= 1.2 ? 2 : 1;
      verdict = `Au-dessus de l'objectif (+${r(eaten.kcal - targets.kcal)} kcal)`;
      tip = "Pas grave si c'est ponctuel : reprends normalement demain, la moyenne de la semaine compte plus.";
    } else {
      grade = 2;
      verdict = "Calories OK mais protéines un peu justes";
    }
    if (!inProgress && protRatio < 0.9 && !tip) tip = `Protéines : ${r(eaten.protein)} g sur ${targets.protein} g. Ajoute une source à chaque repas.`;
    parts.push({
      key: "nourriture",
      label: "Nourriture",
      icon: "🍽️",
      grade,
      verdict,
      detail: `${r(eaten.kcal)} / ${targets.kcal} kcal · protéines ${r(eaten.protein)} / ${targets.protein} g`,
      tip,
    });
  }

  // ---------- Eau ----------
  const goal = waterGoal(profile);
  const ref = inProgress ? Math.max(expectedNow(goal, now), 1) : goal;
  if (water.total === 0 && !inProgress) {
    parts.push({ key: "eau", label: "Eau", icon: "💧", grade: null, verdict: "Rien de noté", detail: "Note ton eau (Nutrition → Eau ou +250 ml sur l'accueil)." });
  } else {
    const ratio = water.total / ref;
    const grade: Grade = ratio >= 0.95 ? 3 : ratio >= 0.7 ? 2 : 1;
    parts.push({
      key: "eau",
      label: "Eau",
      icon: "💧",
      grade,
      verdict: grade === 3 ? (inProgress ? "Bon rythme" : "Bien hydraté") : grade === 2 ? "Un peu juste" : "Pas assez bu",
      detail: `${fmtL(water.total)} / ${fmtL(goal)}${inProgress ? ` (≈ ${fmtL(ref)} attendus à cette heure)` : ""}`,
      tip: grade === 3 ? undefined : "Garde une gourde sur toi en cours et bois un grand verre à chaque repas et avant la séance.",
    });
  }

  // ---------- Sport ----------
  const dayWorkouts = workouts.filter((w) => w.date === day);
  const nbSets = sets.filter((s) => dayWorkouts.some((w) => w.id === s.workoutId)).length;
  const prs = sets.filter((s) => s.isPR && dayWorkouts.some((w) => w.id === s.workoutId)).length;
  const planned = events.filter((e) => e.type === "muscu" || e.type === "foot");
  const cardioMin = activities.reduce((a, x) => a + x.durationMin, 0);
  const done = checks.filter((c) => c.status === "fait");
  const missed = checks.filter((c) => c.status === "pas_fait");
  if (missed.length && !done.length && nbSets === 0) {
    parts.push({
      key: "sport",
      label: "Sport",
      icon: "🏋️",
      grade: missed.every((m) => /blessure|douleur/i.test(m.reason ?? "")) ? 2 : 1,
      verdict: `Séance pas faite${missed[0].reason ? ` (${missed[0].reason.toLowerCase()})` : ""}`,
      detail: missed.map((m) => m.title).join(", "),
      tip: /blessure|douleur/i.test(missed[0].reason ?? "")
        ? "Douleur : repos ou séance légère sur une autre zone ; si ça dure, consulte."
        : /fatigue/i.test(missed[0].reason ?? "")
          ? "Fatigue : vise une nuit plus longue ce soir et fais la séance demain, même un peu raccourcie."
          : "Rattrape-la demain ou cale une séance plus courte (45 min) : la régularité compte plus que la durée.",
    });
  } else if (nbSets > 0 || cardioMin > 0 || done.length) {
    parts.push({
      key: "sport",
      label: "Sport",
      icon: "🏋️",
      grade: 3,
      verdict: prs ? `Séance faite + ${prs} record${prs > 1 ? "s" : ""} 🏆` : missed.length ? "Séance faite (une autre manquée)" : "Séance faite",
      detail: [
        dayWorkouts.length ? `${dayWorkouts.map((w) => w.name).join(", ")} · ${nbSets} séries` : done.filter((c) => c.type === "muscu").map((c) => c.title).join(", ") || null,
        cardioMin ? `cardio / foot ${cardioMin} min` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  } else if (planned.length) {
    parts.push({
      key: "sport",
      label: "Sport",
      icon: "🏋️",
      grade: inProgress ? null : 2,
      verdict: inProgress ? `Prévu : ${planned[0].title} à ${planned[0].startTime}` : "Séance prévue non notée",
      detail: inProgress ? "Pense à noter tes séries pendant la séance." : "Si tu l'as faite, note-la dans Sport pour suivre ta progression.",
    });
  } else {
    parts.push({ key: "sport", label: "Sport", icon: "🏋️", grade: 3, verdict: "Jour de repos", detail: "La récupération fait aussi partie de la prise de masse." });
  }

  // ---------- Synthèse ----------
  // Il faut au moins le sommeil, les repas ou l'eau notés pour juger la journée (le sport seul ne suffit pas).
  const hasData = parts.some((p) => p.key !== "sport" && p.grade !== null);
  const graded = parts.filter((p) => p.grade !== null).map((p) => p.grade as number);
  const avg = graded.length ? graded.reduce((a, b) => a + b, 0) / graded.length : 0;
  const overallGrade: Grade = !hasData ? null : avg >= 2.7 ? 3 : avg >= 2 ? 2 : 1;
  const overall =
    overallGrade === 3
      ? { grade: overallGrade, title: inProgress ? "Journée bien partie" : "Super journée", emoji: "💪" }
      : overallGrade === 2
        ? { grade: overallGrade, title: inProgress ? "Journée correcte, à finir proprement" : "Journée correcte", emoji: "👍" }
        : overallGrade === 1
          ? { grade: overallGrade, title: "Journée à rattraper", emoji: "😬" }
          : { grade: null, title: "Pas assez de données", emoji: "📝" };
  const tips = parts.filter((p) => p.tip).map((p) => p.tip as string).slice(0, 3);
  return { day, inProgress, parts, overall, tips };
}

export const GRADE_STYLE: Record<string, { dot: string; color: string }> = {
  "3": { dot: "🟢", color: "var(--color-ok)" },
  "2": { dot: "🟡", color: "var(--color-carbs)" },
  "1": { dot: "🔴", color: "var(--color-danger)" },
  null: { dot: "⚪", color: "var(--color-muted)" },
};
