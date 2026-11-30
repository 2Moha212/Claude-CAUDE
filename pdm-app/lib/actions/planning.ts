"use client";

import { add, all as allRows, get as getRow, notify, remove, update } from "../idb";
import type { ScheduleEvent } from "../types";

export async function saveEvent(fd: FormData) {
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const recurring = fd.get("recurring") === "on";
  const startTime = String(fd.get("startTime") || "08:00");
  let endTime = String(fd.get("endTime") || startTime);
  if (endTime <= startTime) endTime = startTime; // pas de créneau à cheval sur minuit
  const data = {
    title: String(fd.get("title") || "").trim() || "Créneau",
    type: String(fd.get("type") || "autre"),
    dayOfWeek: recurring ? Number(fd.get("dayOfWeek") || 1) : null,
    date: recurring ? null : String(fd.get("date") || ""),
    startTime,
    endTime,
    location: String(fd.get("location") || "").trim() || null,
    notes: String(fd.get("notes") || "").trim() || null,
    templateId: fd.get("templateId") ? Number(fd.get("templateId")) : null,
  };
  if (id) await update("events", id, data);
  else await add("events", data);
  notify();
}

export async function deleteEvent(id: number) {
  await remove("events", id);
  notify();
}

// ---------- Changer la séance d'un jour ----------

/** « Push — Pecs / Épaules / Triceps » → « Push ». */
export const shortTemplateName = (name: string) => name.split(" — ")[0].trim();

/**
 * Remplace la séance prévue ce jour-là seulement (Push → Pull, séance libre…).
 * Créneau daté (planning automatique, ponctuel) : modifié directement.
 * Créneau récurrent : masqué ce jour-là et remplacé par une copie datée.
 */
export async function switchSession(e: ScheduleEvent, day: string, templateId: number | null, label: string) {
  const title = templateId ? `Muscu — ${label}` : label || "Séance libre";
  if (e.date) {
    if (e.source === "plan") {
      // Copie du planning automatique : on la protège du recalcul et on masque la séance d'origine ce jour-là.
      const dow = ((new Date(day + "T12:00").getDay() + 6) % 7) + 1;
      for (const r of (await allRows("events")).filter((x) => x.date === null && x.dayOfWeek === dow && x.type === e.type && x.title === e.title)) {
        await update("events", r.id, { skipDates: [...new Set([...(r.skipDates ?? []), day])] });
      }
    }
    await update("events", e.id, { title, templateId, type: "muscu", source: e.source === "plan" ? "override" : e.source, notes: e.source === "plan" ? `Changée (prévu : ${e.title})` : e.notes });
  } else {
    const fresh = await getRow("events", e.id);
    if (!fresh) return;
    await update("events", e.id, { skipDates: [...new Set([...(fresh.skipDates ?? []), day])] });
    await add("events", {
      title,
      type: "muscu",
      dayOfWeek: null,
      date: day,
      startTime: e.startTime,
      endTime: e.endTime,
      location: e.location,
      notes: `Changée (d'habitude : ${e.title})`,
      templateId,
      source: "override",
    });
  }
  notify();
}

/** Nouvelle séance type vide (ses exercices se gardent pendant la séance avec « Garder cet ordre… »). */
export async function createTemplate(name: string) {
  const n = name.trim();
  if (!n) return null;
  const existing = (await allRows("templates")).find((t) => t.name.toLowerCase() === n.toLowerCase());
  return existing?.id ?? (await add("templates", { name: n }));
}
