"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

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
  if (id) await prisma.scheduleEvent.update({ where: { id }, data });
  else await prisma.scheduleEvent.create({ data });
  revalidatePath("/", "layout");
}

export async function deleteEvent(id: number) {
  await prisma.scheduleEvent.delete({ where: { id } }).catch(() => null);
  revalidatePath("/", "layout");
}
