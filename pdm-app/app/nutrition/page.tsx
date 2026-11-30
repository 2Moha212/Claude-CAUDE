"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Camera, ChevronLeft, ChevronRight, Flame, Settings2, Trash2 } from "lucide-react";
import { Empty, Loading, MacroPills, PageHeader, ProgressBar, Ring } from "@/components/ui";
import ManualFoodForm from "@/components/ManualFoodForm";
import NutritionChat from "@/components/NutritionChat";
import WaterCard from "@/components/WaterCard";
import { guessMealType } from "@/lib/nutrition";
import { getDaySummary } from "@/lib/data";
import { addDays, formatDayLong, isValidDay, toDayString } from "@/lib/dates";
import { int } from "@/lib/format";
import { MEAL_TYPES, type MealType } from "@/lib/nutrition";
import { ACTIVITY_TYPES, type ActivityType } from "@/lib/sport";
import { deleteFoodEntry } from "@/lib/actions/nutrition";
import { useData } from "@/lib/useData";

export default function NutritionPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Nutrition />
    </Suspense>
  );
}

function Nutrition() {
  const sp = useSearchParams();
  const param = sp.get("date");
  const data = useData(async () => {
    const today = toDayString();
    const day = isValidDay(param) ? param : today;
    return { today, day, ...(await getDaySummary(day)) };
  }, [param]);

  if (!data)
    return (
      <>
        <PageHeader title="Nutrition" />
        <Loading />
      </>
    );

  const { today, day, targets, eaten, left, entries, activities, burned, profile } = data;
  const groups = Object.keys(MEAL_TYPES).map((k) => ({ key: k as MealType, items: entries.filter((e) => e.mealType === k) }));

  return (
    <>
      <PageHeader
        title="Nutrition"
        subtitle={day === today ? `Aujourd'hui · ${formatDayLong(day)}` : formatDayLong(day)}
        action={
          <div className="flex gap-2">
            <Link href={`/nutrition/?date=${addDays(day, -1)}`} replace className="btn-icon" aria-label="Jour précédent">
              <ChevronLeft size={18} />
            </Link>
            {day !== today && (
              <Link href={`/nutrition/?date=${addDays(day, 1)}`} replace className="btn-icon" aria-label="Jour suivant">
                <ChevronRight size={18} />
              </Link>
            )}
            <Link href="/profil/" className="btn-icon" aria-label="Profil et objectifs">
              <Settings2 size={18} />
            </Link>
          </div>
        }
      />

      <section className="card">
        <div className="flex items-center gap-4">
          <Ring value={eaten.kcal} max={targets.kcal}>
            <span className={`text-2xl font-bold tabular-nums ${left.kcal < 0 ? "text-warn" : ""}`}>{int(Math.abs(left.kcal))}</span>
            <span className="text-[10px] uppercase text-muted">{left.kcal < 0 ? "kcal en trop" : "kcal restantes"}</span>
          </Ring>
          <div className="flex-1 space-y-1 text-sm">
            <Stat label="Objectif" value={`${int(targets.kcal)} kcal`} />
            <Stat label="Mangé" value={`${int(eaten.kcal)} kcal`} />
            <Stat label="Maintenance" value={`${int(targets.tdee)} kcal`} />
            <Stat label="Surplus PDM" value={`+${profile.surplus} kcal`} />
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <ProgressBar label="Protéines" value={eaten.protein} max={targets.protein} color="bg-protein" />
          <ProgressBar label="Glucides" value={eaten.carbs} max={targets.carbs} color="bg-carbs" />
          <ProgressBar label="Lipides" value={eaten.fat} max={targets.fat} color="bg-fat" />
        </div>
        {burned > 0 && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-warn/10 p-2.5 text-xs text-warn">
            <Flame size={14} className="mt-0.5 shrink-0" />
            <span>
              {int(burned)} kcal brûlées ({activities.map((a) => ACTIVITY_TYPES[a.type as ActivityType]?.label ?? a.type).join(", ")}).{" "}
              {profile.addExerciseCalories ? "Déjà ajoutées à ton objectif du jour." : "Ton niveau d'activité en tient déjà compte ; mange-en une partie si tu as faim."}
            </span>
          </p>
        )}
      </section>

      <div className="mt-3">
        <WaterCard date={day} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3">
        <Link href={`/nutrition/scan/${day !== today ? `?date=${day}` : ""}`} className="btn-primary py-3.5 text-base">
          <Camera size={20} /> Scanner un repas (photo)
        </Link>
        <ManualFoodForm date={day} />
      </div>

      <div className="mt-3">
        <NutritionChat
          key={day}
          date={day}
          context={{
            today: day,
            mealType: guessMealType(),
            left,
            targets,
            eatenToday: entries.map((e) => `${e.name} ${Math.round(e.grams)} g`),
          }}
        />
      </div>

      <h2 className="section-title">Journal</h2>
      {entries.length === 0 ? (
        <Empty>Rien de noté pour ce jour. Scanne ton assiette ou ajoute un aliment.</Empty>
      ) : (
        <div className="space-y-3">
          {groups
            .filter((g) => g.items.length > 0)
            .map((g) => {
              const t = g.items.reduce((a, e) => ({ kcal: a.kcal + e.kcal, p: a.p + e.protein, c: a.c + e.carbs, f: a.f + e.fat }), { kcal: 0, p: 0, c: 0, f: 0 });
              return (
                <section key={g.key} className="card p-0">
                  <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
                    <h3 className="font-semibold">{MEAL_TYPES[g.key]}</h3>
                    <MacroPills kcal={t.kcal} p={t.p} c={t.c} f={t.f} />
                  </header>
                  <ul className="divide-y divide-line">
                    {g.items.map((e) => (
                      <li key={e.id} className="flex items-center gap-3 px-4 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm">
                            {e.name} <span className="text-muted">· {int(e.grams)} g</span>
                          </p>
                          <MacroPills kcal={e.kcal} p={e.protein} c={e.carbs} f={e.fat} />
                        </div>
                        {e.source !== "manuel" && <span className="chip text-[10px]">{e.source}</span>}
                        <button className="p-1.5 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteFoodEntry(e.id)}>
                          <Trash2 size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
        </div>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex justify-between">
      <span className="text-muted">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </p>
  );
}
