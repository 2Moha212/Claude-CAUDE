"use client";

import { all, get } from "./idb";
import { computeTargets, remaining, sumTotals } from "./nutrition";
import { budgetStatus } from "./budget";
import { isoDayOfWeek } from "./dates";
import { isMovableSport } from "./events";
import type { Profile, ScheduleEvent, WorkoutTemplate } from "./types";

export const DEFAULT_PROFILE: Profile = {
  id: 1,
  name: "Moi",
  sex: "H",
  age: 22,
  heightCm: 178,
  weightKg: 72,
  activity: "modere",
  surplus: 400,
  proteinPerKg: 2,
  fatPerKg: 1,
  addExerciseCalories: false,
  budgetAmount: 60,
  budgetPeriod: "week",
};

export async function getProfile(): Promise<Profile> {
  return (await get("profile", 1)) ?? DEFAULT_PROFILE;
}

/** Bilan nutritionnel d'une journée : objectifs, consommé, restant, calories brûlées en sport. */
export async function getDaySummary(day: string) {
  const [profile, foods, acts] = await Promise.all([getProfile(), all("foodEntries"), all("activities")]);
  const entries = foods.filter((e) => e.date === day).sort((a, b) => a.time.localeCompare(b.time) || a.id - b.id);
  const activities = acts.filter((a) => a.date === day);
  const burned = activities.reduce((a, x) => a + x.kcal, 0);
  const targets = computeTargets(profile, profile.addExerciseCalories ? burned : 0);
  const eaten = sumTotals(entries);
  return { profile, entries, activities, burned, targets, eaten, left: remaining(targets, eaten) };
}

export async function getBudget(today: string) {
  const profile = await getProfile();
  const expenses = (await all("expenses")).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  return { profile, expenses, status: budgetStatus(profile.budgetAmount, profile.budgetPeriod, today, expenses) };
}

export type EventWithTemplate = ScheduleEvent & { template: WorkoutTemplate | null };

/** Créneaux d'un jour donné : récurrents (jour de semaine) + ponctuels (date). */
export async function getEventsForDay(day: string): Promise<EventWithTemplate[]> {
  const [events, templates, profile] = await Promise.all([all("events"), all("templates"), getProfile()]);
  const dow = isoDayOfWeek(day);
  // Jours couverts par le planning automatique : les séances récurrentes sont remplacées par leurs versions décalées.
  const planned = !!profile.planFrom && !!profile.planTo && day >= profile.planFrom && day <= profile.planTo;
  return events
    .filter((e) => (e.date === null && e.dayOfWeek === dow && !(planned && isMovableSport(e)) && !(e.skipDates ?? []).includes(day)) || e.date === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .map((e) => ({ ...e, template: templates.find((t) => t.id === e.templateId) ?? null }));
}
