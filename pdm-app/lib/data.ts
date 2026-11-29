import { prisma } from "./db";
import { computeTargets, remaining, sumTotals } from "./nutrition";
import { budgetStatus } from "./budget";
import { isoDayOfWeek } from "./dates";

export async function getProfile() {
  const p = await prisma.profile.findUnique({ where: { id: 1 } });
  if (p) return p;
  return prisma.profile.create({ data: { id: 1, age: 22, heightCm: 178, weightKg: 72 } });
}

/** Bilan nutritionnel d'une journée : objectifs, consommé, restant, calories brûlées en sport. */
export async function getDaySummary(day: string) {
  const [profile, entries, activities] = await Promise.all([
    getProfile(),
    prisma.foodEntry.findMany({ where: { date: day }, orderBy: [{ time: "asc" }, { id: "asc" }] }),
    prisma.activity.findMany({ where: { date: day } }),
  ]);
  const burned = activities.reduce((a, x) => a + x.kcal, 0);
  const targets = computeTargets(profile, profile.addExerciseCalories ? burned : 0);
  const eaten = sumTotals(entries);
  return { profile, entries, activities, burned, targets, eaten, left: remaining(targets, eaten) };
}

export async function getBudget(today: string) {
  const profile = await getProfile();
  const expenses = await prisma.expense.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }] });
  return { profile, expenses, status: budgetStatus(profile.budgetAmount, profile.budgetPeriod, today, expenses) };
}

/** Créneaux d'un jour donné : récurrents (jour de semaine) + ponctuels (date). */
export async function getEventsForDay(day: string) {
  const events = await prisma.scheduleEvent.findMany({
    where: { OR: [{ dayOfWeek: isoDayOfWeek(day), date: null }, { date: day }] },
    orderBy: { startTime: "asc" },
    include: { template: true },
  });
  return events;
}
