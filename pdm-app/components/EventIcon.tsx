import { BellRing, BookOpen, CalendarClock, Car, Dumbbell, Goal, GraduationCap, PencilLine, Utensils } from "lucide-react";
import { eventStyle } from "@/lib/events";

const ICONS = { cours: GraduationCap, examen: PencilLine, muscu: Dumbbell, foot: Goal, repas: Utensils, revision: BookOpen, trajet: Car, rdv: BellRing, autre: CalendarClock } as const;

/** Pastille colorée + icône du type de créneau : reconnaissable sans lire. */
export default function EventIcon({ type, size = 36 }: { type: string; size?: number }) {
  const Icon = ICONS[type as keyof typeof ICONS] ?? CalendarClock;
  const color = eventStyle(type).color;
  return (
    <span className="flex shrink-0 items-center justify-center rounded-xl" style={{ width: size, height: size, background: `${color}33`, color }}>
      <Icon size={Math.round(size * 0.55)} strokeWidth={2.2} />
    </span>
  );
}
