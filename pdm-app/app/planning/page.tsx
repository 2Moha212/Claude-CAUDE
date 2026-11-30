"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, MapPin, Repeat, Trash2 } from "lucide-react";
import { Empty, Loading, PageHeader } from "@/components/ui";
import EventForm from "@/components/EventForm";
import StartWorkout from "@/components/StartWorkout";
import TimetableCard, { PlanTools } from "@/components/TimetableCard";
import EventIcon from "@/components/EventIcon";
import { BusHint } from "@/components/Bus";
import SessionCheckButtons, { findCheck } from "@/components/SessionCheckButtons";
import SessionSwitcher from "@/components/SessionSwitcher";
import { checksFor, isCheckable } from "@/lib/checks";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { getEventsForDay, type EventWithTemplate } from "@/lib/data";
import type { SessionCheck } from "@/lib/types";
import { addDays, DAY_SHORT, formatDayLong, isValidDay, isoDayOfWeek, nowTime, parseDay, startOfWeek, timeToMinutes, toDayString } from "@/lib/dates";
import { eventStyle, EVENT_TYPES, overlaps } from "@/lib/events";
import { deleteEvent } from "@/lib/actions/planning";

export default function PlanningPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Planning />
    </Suspense>
  );
}

function Planning() {
  const sp = useSearchParams();
  const dayParam = sp.get("day");
  const view = sp.get("view") === "semaine" ? "semaine" : "jour";
  const data = useData(async () => {
    const today = toDayString();
    const day = isValidDay(dayParam) ? dayParam : today;
    const monday = startOfWeek(day);
    const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    const [templates, events, checks] = await Promise.all([all("templates"), Promise.all(week.map((d) => getEventsForDay(d))), checksFor(day)]);
    return { today, day, monday, week, templates: templates.map((t) => ({ id: t.id, name: t.name })), events, checks };
  }, [dayParam]);

  if (!data)
    return (
      <>
        <PageHeader title="Planning" />
        <Loading />
      </>
    );
  const { today, day, monday, week, templates, events, checks } = data;
  const href = (d: string, v = view) => `/planning/?day=${d}&view=${v}`;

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

      <TimetableCard />

      {view === "jour" ? (
        <DayView day={day} today={today} templates={templates} events={events[week.indexOf(day)] ?? []} checks={checks} />
      ) : (
        <WeekView week={week} today={today} all={events} />
      )}

      <div className="mt-4">
        <EventForm defaultDay={day} defaultDow={isoDayOfWeek(day)} templates={templates} />
      </div>
      <PlanTools />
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

function DayView({ day, today, templates, events, checks }: { day: string; today: string; templates: { id: number; name: string }[]; events: EventWithTemplate[]; checks: SessionCheck[] }) {
  const now = nowTime();
  const nowIdx = day === today ? events.findIndex((e) => e.endTime > now) : -1;

  if (events.length === 0) return <Empty>Aucun créneau ce jour-là.</Empty>;

  return (
    <ol className="relative mt-2 space-y-1.5 border-l border-line pl-4">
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
            {e.type === "repas" || e.type === "trajet" ? (
              // Rappels repas : ligne discrète pour laisser ressortir cours, examens et sport.
              <>
              <div className="relative flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs" style={{ background: `${st.color}14` }}>
                <span className="absolute -left-[21px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-bg" style={{ background: st.color }} />
                <EventIcon type={e.type} size={24} />
                <span className="tabular-nums text-muted">{e.type === "trajet" ? `${e.startTime}–${e.endTime}` : e.startTime}</span>
                <span className="min-w-0 flex-1 truncate">
                  {e.title}
                  {e.notes ? <span className="text-muted"> · {e.notes}</span> : null}
                </span>
                <EventForm trigger="link" defaultDay={day} defaultDow={isoDayOfWeek(day)} templates={templates} initial={e} />
                <button className="p-1 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteEvent(e.id)}>
                  <Trash2 size={12} />
                </button>
              </div>
              {!past && <BusHint event={e} day={day} />}
              </>
            ) : (
            <div
              className="relative overflow-hidden rounded-2xl border p-3 pl-4"
              style={{
                background: `${st.color}${e.type === "examen" ? "2b" : "1a"}`,
                borderColor: live ? "var(--color-danger)" : `${st.color}66`,
              }}
            >
              <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: st.color }} />
              <span className="absolute -left-[22px] top-4 h-3 w-3 rounded-full border-2 border-bg" style={{ background: st.color }} />
              <div className="flex items-start gap-3">
                <EventIcon type={e.type} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide" style={{ color: st.color }}>
                    {st.label}
                    <span className="font-semibold tabular-nums text-text/80">
                      {e.startTime}–{e.endTime}
                    </span>
                    {live && <span className="text-danger">● en cours</span>}
                  </p>
                  <p className="font-semibold leading-snug">{e.title}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                    {e.location && (
                      <span className="flex items-center gap-0.5">
                        <MapPin size={10} /> {e.location}
                      </span>
                    )}
                    {e.dayOfWeek && <Repeat size={10} aria-label="Récurrent" />}
                  </p>
                  {e.notes && <p className="text-xs text-muted">{e.notes}</p>}
                  {(e.type === "muscu" || e.type === "foot") &&
                    events
                      .filter((o) => (o.type === "cours" || o.type === "examen") && overlaps(o, e))
                      .map((o) => (
                        <p key={o.id} className="mt-1 text-xs font-medium text-warn">
                          ⚠ En même temps que {o.type === "examen" ? "l'examen" : "le cours"} « {o.title} » ({o.startTime}–{o.endTime}) : décale ta séance.
                        </p>
                      ))}
                  {e.type === "muscu" && day >= today && !findCheck(checks, e) && <SessionSwitcher event={e} day={day} />}
                  {isCheckable(e) && day <= today && <SessionCheckButtons event={e} date={day} check={findCheck(checks, e)} small />}
                  {e.type === "revision" && day >= today && (
                    <Link href={`/revisions/?subject=${encodeURIComponent(e.title.replace(/^Révisions\s*:\s*/, ""))}`} className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-ink">
                      ▶ Réviser (minuteur)
                    </Link>
                  )}
                  <div className="mt-1.5 flex items-center gap-4">
                    {e.type === "muscu" && day === today && !findCheck(checks, e) && (
                      <StartWorkout templateId={e.templateId} name={e.template?.name ?? e.title} className="text-xs font-semibold text-accent">
                        Démarrer la séance →
                      </StartWorkout>
                    )}
                    <EventForm trigger="link" defaultDay={day} defaultDow={isoDayOfWeek(day)} templates={templates} initial={e} />
                    <button className="flex items-center gap-1 text-xs text-muted active:text-danger" onClick={() => deleteEvent(e.id)}>
                      <Trash2 size={12} /> Supprimer
                    </button>
                  </div>
                </div>
              </div>
            </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function WeekView({ week, today, all }: { week: string[]; today: string; all: EventWithTemplate[][] }) {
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
            <Link key={d} href={`/planning/?day=${d}&view=jour`} className={`relative rounded-md ${d === today ? "bg-accent/5" : ""}`} style={{ height: H }}>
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
                    style={{ top, height, background: st.color, opacity: e.type === "repas" ? 0.45 : 0.95, zIndex: e.type === "repas" ? 0 : e.type === "examen" ? 2 : 1 }}
                    title={`${e.startTime}–${e.endTime} ${e.title}`}
                  >
                    {height > 18 ? e.title.replace(/^Révisions : /, "📖 ").replace(/^Trajet → /, "🚗 ") : ""}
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
