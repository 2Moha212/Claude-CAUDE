"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { saveEvent } from "@/lib/actions/planning";
import { EVENT_TYPES } from "@/lib/events";
import { DAY_NAMES } from "@/lib/dates";

export interface EventFormValue {
  id?: number;
  title: string;
  type: string;
  dayOfWeek: number | null;
  date: string | null;
  startTime: string;
  endTime: string;
  location: string | null;
  notes: string | null;
  templateId: number | null;
}

export default function EventForm({
  initial,
  defaultDay,
  defaultDow,
  templates,
  trigger = "button",
}: {
  initial?: EventFormValue;
  defaultDay: string;
  defaultDow: number;
  templates: { id: number; name: string }[];
  trigger?: "button" | "link";
}) {
  const [open, setOpen] = useState(false);
  const [recurring, setRecurring] = useState(initial ? initial.dayOfWeek !== null : true);
  const [type, setType] = useState(initial?.type ?? "cours");
  const [pending, start] = useTransition();

  if (!open)
    return trigger === "link" ? (
      <button className="text-xs text-accent" onClick={() => setOpen(true)}>
        Modifier
      </button>
    ) : (
      <button className="btn-primary w-full" onClick={() => setOpen(true)}>
        <Plus size={16} /> Ajouter un créneau
      </button>
    );

  return (
    <form
      className="card mt-2 space-y-3 text-left"
      action={(fd) =>
        start(async () => {
          await saveEvent(fd);
          setOpen(false);
        })
      }
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{initial ? "Modifier le créneau" : "Nouveau créneau"}</p>
        <button type="button" className="btn-icon" onClick={() => setOpen(false)} aria-label="Fermer">
          <X size={16} />
        </button>
      </div>
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input name="title" required defaultValue={initial?.title} placeholder="Intitulé (ex : Fiscalité, Push, Déjeuner…)" className="input" />
      <div className="grid grid-cols-3 gap-1">
        {Object.entries(EVENT_TYPES).map(([k, v]) => (
          <label key={k} className="cursor-pointer">
            <input type="radio" name="type" value={k} checked={type === k} onChange={() => setType(k)} className="peer sr-only" />
            <span className="block rounded-lg border border-line py-1.5 text-center text-[11px] peer-checked:border-accent peer-checked:text-accent">{v.label}</span>
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="recurring" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
        Toutes les semaines
      </label>
      {recurring ? (
        <select name="dayOfWeek" defaultValue={initial?.dayOfWeek ?? defaultDow} className="input">
          {DAY_NAMES.map((d, i) => (
            <option key={d} value={i + 1}>
              {d}
            </option>
          ))}
        </select>
      ) : (
        <input type="date" name="date" defaultValue={initial?.date ?? defaultDay} className="input" />
      )}
      <div className="grid grid-cols-2 gap-2">
        <label>
          <span className="label">Début</span>
          <input type="time" name="startTime" required defaultValue={initial?.startTime ?? "08:00"} className="input" />
        </label>
        <label>
          <span className="label">Fin</span>
          <input type="time" name="endTime" required defaultValue={initial?.endTime ?? "10:00"} className="input" />
        </label>
      </div>
      <input name="location" defaultValue={initial?.location ?? ""} placeholder="Lieu (salle, terrain…)" className="input" />
      {type === "muscu" && templates.length > 0 && (
        <select name="templateId" defaultValue={initial?.templateId ?? ""} className="input">
          <option value="">Séance type (facultatif)</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      )}
      <input name="notes" defaultValue={initial?.notes ?? ""} placeholder="Notes" className="input" />
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "…" : "Enregistrer"}
      </button>
    </form>
  );
}
