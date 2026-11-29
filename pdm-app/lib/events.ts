export const EVENT_TYPES = {
  cours: { label: "Cours", color: "#60a5fa", bg: "bg-[#60a5fa]/15", text: "text-[#93c5fd]" },
  examen: { label: "Examen", color: "#f87171", bg: "bg-[#f87171]/15", text: "text-[#fca5a5]" },
  muscu: { label: "Muscu", color: "#a3e635", bg: "bg-[#a3e635]/15", text: "text-[#bef264]" },
  foot: { label: "Foot", color: "#34d399", bg: "bg-[#34d399]/15", text: "text-[#6ee7b7]" },
  repas: { label: "Repas", color: "#fbbf24", bg: "bg-[#fbbf24]/15", text: "text-[#fcd34d]" },
  autre: { label: "Autre", color: "#c084fc", bg: "bg-[#c084fc]/15", text: "text-[#d8b4fe]" },
} as const;

export type EventType = keyof typeof EVENT_TYPES;

export function eventStyle(type: string) {
  return EVENT_TYPES[type as EventType] ?? EVENT_TYPES.autre;
}

export interface LiteEvent {
  id: number;
  title: string;
  type: string;
  startTime: string;
  endTime: string;
  location: string | null;
}

/** Créneaux qui se chevauchent (même jour) — pour signaler une séance de sport en même temps qu'un cours. */
export function overlaps(a: { startTime: string; endTime: string }, b: { startTime: string; endTime: string }) {
  return a.startTime < b.endTime && b.startTime < a.endTime;
}
