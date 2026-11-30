"use client";

import { addMany, all, clearAll, notify, TABLES } from "./idb";
import type { TableName } from "./types";

const LAST = "pdm-last-backup";
export function lastBackup(): string | null {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
}

/**
 * Sauvegarde complète (JSON, photos comprises) : les données ne vivent que dans ce navigateur.
 * Sur iPhone : feuille de partage → « Enregistrer dans Fichiers » (iCloud Drive) ; sinon téléchargement.
 * Renvoie "shared" | "downloaded" | "cancelled".
 */
export async function exportData(): Promise<"shared" | "downloaded" | "cancelled"> {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = await all(t);
  const name = `pdm-tracker-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify({ app: "pdm-tracker", version: 2, exportedAt: new Date().toISOString(), data })], { type: "application/json" });
  const done = () => {
    try {
      localStorage.setItem(LAST, new Date().toISOString().slice(0, 10));
    } catch {
      /* rien */
    }
    window.dispatchEvent(new Event("pdm-backup"));
  };
  const file = new File([blob], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try {
      await navigator.share({ files: [file], title: "Sauvegarde PDM Tracker" });
      done();
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  done();
  return "downloaded";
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
