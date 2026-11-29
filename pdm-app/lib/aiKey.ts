"use client";

// Clé API Anthropic de l'utilisateur : stockée uniquement dans ce navigateur (jamais dans le code, ni dans les sauvegardes).
const KEY = "pdm-anthropic-key";

export function getAiKey(): string | null {
  try {
    return localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
}

export function setAiKey(value: string) {
  try {
    localStorage.setItem(KEY, value.trim());
  } catch {
    /* stockage indisponible (navigation privée) */
  }
}

export function clearAiKey() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* rien */
  }
}

export const maskKey = (k: string) => (k.length > 14 ? `${k.slice(0, 10)}…${k.slice(-4)}` : "••••");
