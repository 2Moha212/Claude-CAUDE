export const EVENT_TYPES = {
  cours: { label: "Cours", color: "#60a5fa", bg: "bg-[#60a5fa]/15", text: "text-[#93c5fd]" },
  examen: { label: "Examen", color: "#f87171", bg: "bg-[#f87171]/15", text: "text-[#fca5a5]" },
  muscu: { label: "Muscu", color: "#a3e635", bg: "bg-[#a3e635]/15", text: "text-[#bef264]" },
  foot: { label: "Foot", color: "#34d399", bg: "bg-[#34d399]/15", text: "text-[#6ee7b7]" },
  revision: { label: "Révisions", color: "#22d3ee", bg: "bg-[#22d3ee]/15", text: "text-[#67e8f9]" },
  trajet: { label: "Trajet", color: "#94a3b8", bg: "bg-[#94a3b8]/15", text: "text-[#cbd5e1]" },
  rdv: { label: "Rendez-vous", color: "#f472b6", bg: "bg-[#f472b6]/15", text: "text-[#f9a8d4]" },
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

/** Créneau sportif récurrent que le planning automatique peut déplacer (muscu, foot, cardio). Jamais un créneau perso. */
export function isMovableSport(e: { type: string; title: string }) {
  if (e.type === "muscu" || e.type === "foot") return true;
  return e.type === "autre" && /marche|cardio|course|footing|vélo|velo|hiit|natation|sport/i.test(e.title);
}
