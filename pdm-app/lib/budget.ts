import { addDays, daysBetween, parseDay, startOfWeek, toDayString } from "./dates";

export function periodBounds(period: string, today: string) {
  if (period === "month") {
    const d = parseDay(today);
    const start = toDayString(new Date(d.getFullYear(), d.getMonth(), 1));
    const end = toDayString(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    return { start, end };
  }
  const start = startOfWeek(today);
  return { start, end: addDays(start, 6) };
}

export interface BudgetStatus {
  start: string;
  end: string;
  budget: number;
  spent: number;
  remaining: number;
  totalDays: number;
  daysElapsed: number;
  avgPerDay: number;
  allowedPerDay: number;
  expectedSpent: number;
  projected: number;
  overPace: boolean;
  overBudget: boolean;
}

export function budgetStatus(budget: number, period: string, today: string, expenses: { date: string; amount: number }[]): BudgetStatus {
  const { start, end } = periodBounds(period, today);
  const inPeriod = expenses.filter((e) => e.date >= start && e.date <= end);
  const spent = inPeriod.reduce((a, e) => a + e.amount, 0);
  const totalDays = daysBetween(start, end) + 1;
  const daysElapsed = Math.min(totalDays, daysBetween(start, today) + 1);
  const avgPerDay = spent / daysElapsed;
  const allowedPerDay = budget / totalDays;
  const expectedSpent = allowedPerDay * daysElapsed;
  const projected = avgPerDay * totalDays;
  return {
    start,
    end,
    budget,
    spent,
    remaining: budget - spent,
    totalDays,
    daysElapsed,
    avgPerDay,
    allowedPerDay,
    expectedSpent,
    projected,
    // Les courses tombent par paquets : on tolère 15 % d'avance sur le rythme avant d'alerter.
    overPace: spent > expectedSpent * 1.15 && spent > 0,
    overBudget: spent > budget,
  };
}
