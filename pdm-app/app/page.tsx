"use client";

import Link from "next/link";
import { BookOpen, Bot, Bus, TrendingUp, Camera, ChevronRight, Dumbbell, Flame, GraduationCap, PiggyBank, Plus, Receipt, Trophy, UserRound } from "lucide-react";
import LiveBanner from "@/components/LiveBanner";
import { BusCard } from "@/components/Bus";
import SpotifyCard from "@/components/Spotify";
import StudyCard from "@/components/StudyCard";
import WeeklyCards from "@/components/WeeklyCards";
import SleepCard from "@/components/SleepCard";
import NapCard from "@/components/NapCard";
import RecapCard from "@/components/RecapCard";
import WaterCard from "@/components/WaterCard";
import SessionCheckButtons, { findCheck } from "@/components/SessionCheckButtons";
import SessionSwitcher from "@/components/SessionSwitcher";
import { checksFor, isCheckable } from "@/lib/checks";
import StartWorkout from "@/components/StartWorkout";
import { Loading, MacroPills, PageHeader, Ring } from "@/components/ui";
import { getBudget, getDaySummary, getEventsForDay, type EventWithTemplate } from "@/lib/data";
import { addDays, daysBetween, formatDayLong, toDayString } from "@/lib/dates";
import { euro, int } from "@/lib/format";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";

async function load() {
  const today = toDayString();
  const [summary, budget, todayEvents, tomorrowEvents, workouts, sets, exercises] = await Promise.all([
    getDaySummary(today),
    getBudget(today),
    getEventsForDay(today),
    getEventsForDay(addDays(today, 1)),
    all("workouts"),
    all("sets"),
    all("exercises"),
  ]);
  const todayWorkouts = workouts
    .filter((w) => w.date === today)
    .map((w) => ({ ...w, setCount: sets.filter((s) => s.workoutId === w.id).length }));
  const recentPRs = sets
    .filter((s) => s.isPR)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3)
    .map((s) => ({ ...s, exerciseName: exercises.find((e) => e.id === s.exerciseId)?.name ?? "?" }));
  const nextExam = (await all("events"))
    .filter((e) => e.type === "examen" && e.date && e.date >= today)
    .sort((a, b) => (a.date! + a.startTime).localeCompare(b.date! + b.startTime))[0];
  const checks = await checksFor(today);
  return { today, summary, budget, todayEvents, tomorrowEvents, todayWorkouts, recentPRs, nextExam, checks };
}

const lite = (e: EventWithTemplate) => ({ id: e.id, title: e.title, type: e.type, startTime: e.startTime, endTime: e.endTime, location: e.location });

export default function Home() {
  const data = useData(load, []);

  return (
    <>
      <PageHeader
        title={data?.summary.profile.name && data.summary.profile.name !== "Moi" ? `Salut ${data.summary.profile.name} 👋` : "Salut 👋"}
        subtitle={data ? formatDayLong(data.today) : " "}
        action={
          <Link href="/profil/" className="btn-icon" aria-label="Profil">
            <UserRound size={18} />
          </Link>
        }
      />
      {!data ? <Loading lines={4} /> : <HomeContent data={data} />}
    </>
  );
}

function HomeContent({ data }: { data: Awaited<ReturnType<typeof load>> }) {
  const { today, summary, budget, todayEvents, tomorrowEvents, todayWorkouts, recentPRs, nextExam, checks } = data;
  const examIn = nextExam?.date ? daysBetween(today, nextExam.date) : null;
  const { targets, eaten, left, burned, profile } = summary;
  const sessions = todayEvents.filter((e) => isCheckable(e));
  const b = budget.status;

  return (
    <>
      <LiveBanner day={today} today={todayEvents.map(lite)} tomorrow={tomorrowEvents.map(lite)} />
      <BusCard events={todayEvents} day={today} />
      <StudyCard events={todayEvents} />
      <SpotifyCard invite />

      {nextExam && examIn !== null && examIn <= 21 && (
        <Link href={`/planning/?day=${nextExam.date}&view=jour`} className="card mt-3 flex items-center gap-3 border-danger/40 py-3">
          <GraduationCap size={20} className="shrink-0 text-danger" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">Examen : {nextExam.title}</p>
            <p className="truncate text-xs text-muted">
              {formatDayLong(nextExam.date!)} · {nextExam.startTime}
              {nextExam.location ? ` · ${nextExam.location}` : ""}
            </p>
          </div>
          <span className="shrink-0 text-right text-sm font-bold text-danger">{examIn === 0 ? "auj." : examIn === 1 ? "demain" : `J-${examIn}`}</span>
        </Link>
      )}

      <Link href="/nutrition/" className="card mt-3 flex items-center gap-4">
        <Ring value={eaten.kcal} max={targets.kcal} size={112}>
          <span className="text-xl font-bold tabular-nums">{int(Math.max(0, left.kcal))}</span>
          <span className="text-[10px] uppercase text-muted">kcal restantes</span>
        </Ring>
        <div className="min-w-0 flex-1 space-y-1.5 text-sm">
          <p className="font-semibold">Objectif PDM : {int(targets.kcal)} kcal</p>
          <p className="text-muted">
            Protéines restantes : <b className="text-protein">{int(Math.max(0, left.protein))} g</b>
          </p>
          <MacroPills kcal={eaten.kcal} p={eaten.protein} c={eaten.carbs} f={eaten.fat} />
          {burned > 0 && (
            <p className="flex items-center gap-1 text-xs text-warn">
              <Flame size={12} /> {int(burned)} kcal brûlées en sport{profile.addExerciseCalories ? " (ajoutées)" : ""}
            </p>
          )}
        </div>
        <ChevronRight size={18} className="text-muted" />
      </Link>

      <RecapCard />
      <WeeklyCards />
      <WaterCard compact />
      <SleepCard />
      <NapCard compact />

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="card">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Dumbbell size={14} /> Séance du jour
          </p>
          {sessions.length === 0 ? (
            <p className="mt-2 text-sm">Repos / récup 🧘</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {sessions.map((s) => {
                const done = todayWorkouts.find((w) => s.templateId && w.templateId === s.templateId);
                return (
                  <li key={s.id} className="text-sm">
                    <p className="font-semibold leading-tight">{s.title}</p>
                    <p className="flex items-center gap-2 text-xs text-muted">
                      {s.startTime}
                      {s.type === "muscu" && !findCheck(checks, s) && !done && <SessionSwitcher event={s} day={today} />}
                    </p>
                    {s.type === "muscu" && !findCheck(checks, s) &&
                      (done ? (
                        <Link href={`/sport/seance/?id=${done.id}`} className="mt-1 inline-block text-xs text-accent">
                          En cours · {done.setCount} séries →
                        </Link>
                      ) : (
                        <StartWorkout templateId={s.templateId} name={s.template?.name ?? s.title} className="mt-1 text-xs font-semibold text-accent">
                          Démarrer →
                        </StartWorkout>
                      ))}
                    <SessionCheckButtons event={s} date={today} check={findCheck(checks, s)} small />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <Link href="/frigo/?tab=budget" className="card block">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <PiggyBank size={14} /> Budget {profile.budgetPeriod === "week" ? "semaine" : "mois"}
          </p>
          <p className={`mt-2 text-xl font-bold tabular-nums ${b.remaining < 0 ? "text-danger" : ""}`}>{euro(b.remaining)}</p>
          <p className="text-xs text-muted">
            restant sur {euro(b.budget)} · {euro(b.avgPerDay)}/j
          </p>
          {(b.overPace || b.overBudget) && <p className="mt-1 text-xs font-medium text-warn">{b.overBudget ? "Budget dépassé" : "Au-dessus du rythme prévu"}</p>}
        </Link>
      </div>

      <h2 className="section-title">Actions rapides</h2>
      <Link href="/coach/" className="card mb-3 flex items-center gap-3 border-accent/40 active:scale-[0.99]">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink">
          <Bot size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Une question ? Demande au coach</span>
          <span className="block truncate text-xs text-muted">« Riz à midi, pâtes ou riz ce soir ? » · « Quoi manger avant ma séance ? »</span>
        </span>
        <ChevronRight size={18} className="text-muted" />
      </Link>
      <div className="grid grid-cols-3 gap-3">
        <QuickAction href="/nutrition/scan/" icon={<Camera size={22} />} label="Scanner un repas" />
        <QuickAction href="/sport/?tab=cardio" icon={<Plus size={22} />} label="Cardio / foot" />
        <QuickAction href="/frigo/?tab=budget#depense" icon={<Receipt size={22} />} label="Ticket de courses" />
        <QuickAction href="/bus/" icon={<Bus size={22} />} label="Bus 34 en direct" />
        <QuickAction href="/progres/" icon={<TrendingUp size={22} />} label="Progrès" />
        <QuickAction href="/revisions/" icon={<BookOpen size={22} />} label="Révisions" />
      </div>

      {recentPRs.length > 0 && (
        <>
          <h2 className="section-title">Derniers records</h2>
          <ul className="card divide-y divide-line py-1">
            {recentPRs.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                <Trophy size={16} className="text-carbs" />
                <span className="flex-1 truncate">{s.exerciseName}</span>
                <span className="tabular-nums">
                  {s.weightKg} kg × {s.reps}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function QuickAction({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="card flex flex-col items-center gap-2 px-2 py-4 text-center text-xs font-medium active:scale-[0.98]">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/15 text-accent">{icon}</span>
      {label}
    </Link>
  );
}
