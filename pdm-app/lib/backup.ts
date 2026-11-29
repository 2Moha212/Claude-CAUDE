"use client";

import { addMany, all, clearAll, notify, TABLES } from "./idb";
import type { TableName } from "./types";

/** Sauvegarde complète (JSON) : les données ne vivent que dans ce navigateur. */
export async function exportData() {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = await all(t);
  const blob = new Blob([JSON.stringify({ app: "pdm-tracker", version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pdm-tracker-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importData(file: File) {
  const json = JSON.parse(await file.text()) as { app?: string; data?: Record<string, unknown[]> };
  if (json.app !== "pdm-tracker" || !json.data) throw new Error("Ce fichier n'est pas une sauvegarde PDM Tracker.");
  await clearAll();
  for (const t of TABLES) {
    const rows = json.data[t];
    if (Array.isArray(rows)) await addMany(t as TableName, rows as never[]);
  }
  notify();
}
