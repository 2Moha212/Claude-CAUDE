"use client";

import { useState } from "react";
import { Plus, Repeat2, X } from "lucide-react";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { createTemplate, shortTemplateName, switchSession } from "@/lib/actions/planning";
import type { ScheduleEvent } from "@/lib/types";

/** « Changer » : remplace la séance prévue ce jour-là (autre séance type, séance libre, ou nouvelle séance type). */
export default function SessionSwitcher({ event, day }: { event: ScheduleEvent; day: string }) {
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const templates = useData(() => all("templates"), []);

  if (!open)
    return (
      <button className="inline-flex items-center gap-1 text-[11px] font-medium text-muted underline-offset-2 active:text-accent" onClick={() => setOpen(true)}>
        <Repeat2 size={12} /> Changer
      </button>
    );

  const pick = async (templateId: number | null, label: string) => {
    await switchSession(event, day, templateId, label);
    setOpen(false);
  };

  return (
    <div className="mt-1.5 space-y-1.5 rounded-xl border border-line bg-surface-2 p-2">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold">Faire plutôt…</p>
        <button className="text-muted" aria-label="Fermer" onClick={() => setOpen(false)}>
          <X size={14} />
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {(templates ?? []).map((t) => (
          <button
            key={t.id}
            className={`chip py-1 text-[11px] ${t.id === event.templateId ? "border-accent text-accent" : ""}`}
            onClick={() => pick(t.id, shortTemplateName(t.name))}
          >
            {shortTemplateName(t.name)}
          </button>
        ))}
        <button className="chip py-1 text-[11px]" onClick={() => pick(null, "Séance libre")}>
          Séance libre
        </button>
      </div>
      <form
        className="flex gap-1"
        onSubmit={async (e) => {
          e.preventDefault();
          const id = await createTemplate(newName);
          if (id) await pick(id, shortTemplateName(newName));
          setNewName("");
        }}
      >
        <input className="input py-1.5 text-xs" placeholder="Nouvelle séance type (ex. Jambes)" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn-ghost shrink-0 px-2 py-1.5" aria-label="Créer" disabled={!newName.trim()}>
          <Plus size={14} />
        </button>
      </form>
    </div>
  );
}
