import Link from "next/link";
import { ChevronLeft, ChevronRight, MapPin, Repeat, Trash2 } from "lucide-react";
import { Empty, PageHeader } from "@/components/ui";
import EventForm from "@/components/EventForm";
import { prisma } from "@/lib/db";
import { getEventsForDay } from "@/lib/data";
import { addDays, DAY_SHORT, formatDayLong, isValidDay, isoDayOfWeek, nowTime, parseDay, startOfWeek, timeToMinutes, toDayString } from "@/lib/dates";
import { eventStyle, EVENT_TYPES } from "@/lib/events";
import { createWorkout } from "../actions/sport";
import { deleteEvent } from "../actions/planning";

export const dynamic = "force-dynamic";

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ day?: string; view?: string }> }) {
  const sp = await searchParams;
  const today = toDayString();
  const day = isValidDay(sp.day) ? sp.day : today;
  const view = sp.view === "semaine" ? "semaine" : "jour";
  const monday = startOfWeek(day);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const templates = await prisma.workoutTemplate.findMany({ select: { id: true, name: true } });
  const href = (d: string, v = view) => `/planning?day=${d}&view=${v}`;

  return (
    <>
      <PageHeader
        title="Planning"
        subtitle={view === "jour" ? formatDayLong(day) : `Semaine du ${parseDay(monday).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`}
        action={
          <div className="flex rounded-xl border border-line bg-surface p-1 text-xs font-medium">
            <Link href={href(day, "jour")} replace className={`rounded-lg px-3 py-1.5 ${view === "jour" ? "bg-surface-2" : "text-muted"}`}>
              Jour
            </Link>
            <Link href={href(day, "semaine")} replace className={`rounded-lg px-3 py-1.5 ${view === "semaine" ? "bg-surface-2" : "text-muted"}`}>
              Semaine
            </Link>
          </div>
        }
      />

      {/* Bandeau des 7 jours */}
      <div className="sticky top-0 z-30 -mx-4 flex items-center gap-1 bg-bg/90 px-4 py-2 backdrop-blur">
        <Link href={href(addDays(day, -7))} replace className="btn-icon h-12 w-7 shrink-0 border-0 bg-transparent" aria-label="Semaine précédente">
          <ChevronLeft size={18} />
        </Link>
        <div className="grid flex-1 grid-cols-7 gap-1">
          {week.map((d, i) => (
            <Link
              key={d}
              href={href(d, "jour")}
              replace
              className={`flex flex-col items-center rounded-xl py-1.5 text-xs ${d === day && view === "jour" ? "bg-accent font-bold text-accent-ink" : d === today ? "border border-accent/60" : "bg-surface"}`}
            >
              <span className="opacity-70">{DAY_SHORT[i]}</span>
              <span className="text-sm font-semibold">{parseDay(d).getDate()}</span>
            </Link>
          ))}
        </div>
        <Link href={href(addDays(day, 7))} replace className="btn-icon h-12 w-7 shrink-0 border-0 bg-transparent" aria-label="Semaine suivante">
          <ChevronRight size={18} />
        </Link>
      </div>

      {view === "jour" ? <DayView day={day} today={today} templates={templates} /> : <WeekView week={week} today={today} />}

      <div className="mt-4">
        <EventForm defaultDay={day} defaultDow={isoDayOfWeek(day)} templates={templates} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.entries(EVENT_TYPES).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1 text-[11px] text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: v.color }} /> {v.label}
          </span>
        ))}
      </div>
    </>
  );
}

async function DayView({ day, today, templates }: { day: string; today: string; templates: { id: number; name: string }[] }) {
  const events = await getEventsForDay(day);
  const now = nowTime();
  const nowIdx = day === today ? events.findIndex((e) => e.endTime > now) : -1;

  if (events.length === 0) return <Empty>Aucun créneau ce jour-là.</Empty>;

  return (
    <ol className="relative mt-2 space-y-2 border-l border-line pl-4">
      {events.map((e, i) => {
        const st = eventStyle(e.type);
        const live = day === today && e.startTime <= now && now < e.endTime;
        const past = day < today || (day === today && e.endTime <= now);
        return (
          <li key={e.id} className={past ? "opacity-50" : ""}>
            {i === nowIdx && !live && (
              <div className="-ml-[21px] mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase text-danger">
                <span className="h-2.5 w-2.5 rounded-full bg-danger" /> maintenant · {now}
              </div>
            )}
            <div className={`card relative p-3 ${live ? "border-danger/60" : ""}`}>
              <span className="absolute -left-[22px] top-4 h-3 w-3 rounded-full border-2 border-bg" style={{ background: st.color }} />
              <div className="flex items-start gap-3">
                <div className="w-12 shrink-0 text-xs tabular-nums">
                  <p className="font-semibold">{e.startTime}</p>
                  <p className="text-muted">{e.endTime}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {e.title} {live && <span className="ml-1 text-[10px] font-bold uppercase text-danger">● en cours</span>}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                    <span className={st.text}>{st.label}</span>
                    {e.location && (
                      <span className="flex items-center gap-0.5">
                        <MapPin size={10} /> {e.location}
                      </span>
                    )}
                    {e.dayOfWeek && <Repeat size={10} aria-label="Récurrent" />}
                  </p>
                  {e.notes && <p className="text-xs text-muted">{e.notes}</p>}
                  <div className="mt-1.5 flex items-center gap-4">
                    {e.type === "muscu" && day === today && (
                      <form action={createWorkout}>
                        <input type="hidden" name="templateId" value={e.templateId ?? ""} />
                        <input type="hidden" name="name" value={e.template?.name ?? e.title} />
                        <button className="text-xs font-semibold text-accent">Démarrer la séance →</button>
                      </form>
                    )}
                    <EventForm trigger="link" defaultDay={day} defaultDow={isoDayOfWeek(day)} templates={templates} initial={e} />
                    <form action={deleteEvent.bind(null, e.id)}>
                      <button className="flex items-center gap-1 text-xs text-muted active:text-danger">
                        <Trash2 size={12} /> Supprimer
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

async function WeekView({ week, today }: { week: string[]; today: string }) {
  const all = await Promise.all(week.map((d) => getEventsForDay(d)));
  const START = 7 * 60;
  const END = 22 * 60;
  const H = 15 * 44; // 44 px par heure
  const y = (t: string) => ((Math.min(END, Math.max(START, timeToMinutes(t))) - START) / (END - START)) * H;
  const hours = Array.from({ length: 16 }, (_, i) => 7 + i);

  return (
    <div className="card mt-2 overflow-hidden p-2">
      <div className="flex">
        <div className="relative w-7 shrink-0" style={{ height: H }}>
          {hours.map((h) => (
            <span key={h} className="absolute -translate-y-1/2 text-[9px] text-muted" style={{ top: ((h * 60 - START) / (END - START)) * H }}>
              {h}h
            </span>
          ))}
        </div>
        <div className="grid flex-1 grid-cols-7 gap-0.5">
          {week.map((d, i) => (
            <Link key={d} href={`/planning?day=${d}&view=jour`} className={`relative rounded-md ${d === today ? "bg-accent/5" : ""}`} style={{ height: H }}>
              {hours.map((h) => (
                <span key={h} className="absolute inset-x-0 border-t border-line/50" style={{ top: ((h * 60 - START) / (END - START)) * H }} />
              ))}
              {all[i].map((e) => {
                const st = eventStyle(e.type);
                const top = y(e.startTime);
                const height = Math.max(10, y(e.endTime) - top);
                return (
                  <span
                    key={e.id}
                    className="absolute inset-x-0.5 overflow-hidden rounded px-0.5 text-[8px] font-medium leading-tight text-black"
                    style={{ top, height, background: st.color, opacity: e.type === "repas" ? 0.6 : 0.95 }}
                    title={`${e.startTime}–${e.endTime} ${e.title}`}
                  >
                    {height > 18 ? e.title : ""}
                  </span>
                );
              })}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
