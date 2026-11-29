"use client";

// Analyse photo d'un repas avec Gemini (Google), appelée directement depuis le navigateur avec la clé de l'utilisateur.
// L'offre gratuite de l'API Gemini suffit pour quelques repas par jour.

import { getGeminiModel, setGeminiModel } from "./aiKey";
import { promptWithHint, VisionError, type MealAnalysis } from "./mealPrompt";

const API = "https://generativelanguage.googleapis.com/v1beta";
const FALLBACK_MODELS = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-2.0-flash"];

// Schéma de réponse au format attendu par l'API Gemini (sous-ensemble OpenAPI).
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING", description: "Nom de l'aliment en français" },
          grams: { type: "NUMBER", description: "Poids estimé tel que servi, en grammes" },
          kcal: { type: "NUMBER" },
          protein: { type: "NUMBER" },
          carbs: { type: "NUMBER" },
          fat: { type: "NUMBER" },
          confidence: { type: "STRING", enum: ["faible", "moyenne", "elevee"] },
        },
        required: ["name", "grams", "kcal", "protein", "carbs", "fat", "confidence"],
      },
    },
    notes: { type: "STRING" },
  },
  required: ["items", "notes"],
};

interface GeminiError {
  error?: { code?: number; message?: string; status?: string; details?: { reason?: string }[] };
}

async function call(key: string, path: string, init?: RequestInit) {
  let res: Response;
  try {
    res = await fetch(`${API}/${path}`, { ...init, headers: { "Content-Type": "application/json", "x-goog-api-key": key, ...(init?.headers ?? {}) } });
  } catch {
    throw new VisionError("Pas de connexion à Gemini (réseau ?).");
  }
  const body = (await res.json().catch(() => ({}))) as GeminiError & Record<string, unknown>;
  return { res, body };
}

function toError(status: number, body: GeminiError): VisionError {
  const msg = body.error?.message ?? "";
  const reason = body.error?.details?.map((d) => d.reason).join(" ") ?? "";
  if (/API_KEY_INVALID|API key not valid/i.test(msg + reason)) return new VisionError("Clé Gemini refusée : vérifie-la dans Profil → Analyse photo.");
  if (status === 429) return new VisionError("Quota gratuit Gemini atteint pour le moment (limite par minute ou par jour). Réessaie un peu plus tard.");
  if (status === 403) return new VisionError(`Accès refusé par Gemini : ${msg || "clé ou pays non autorisé"}.`);
  if (status >= 500) return new VisionError("Gemini est momentanément surchargé. Réessaie dans un instant.");
  return new VisionError(`Erreur Gemini (${status}) : ${msg || "requête refusée"}`);
}

/** Choisit le meilleur modèle « Flash » disponible pour cette clé (les noms évoluent, on ne les code pas en dur). */
export async function pickModel(key: string): Promise<string> {
  const { res, body } = await call(key, "models?pageSize=1000");
  if (!res.ok) throw toError(res.status, body);
  const models = ((body as { models?: { name: string; supportedGenerationMethods?: string[] }[] }).models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""));
  const pick =
    (models.includes("gemini-flash-latest") && "gemini-flash-latest") ||
    best(models.filter((m) => /^gemini-[\d.]+-flash(-\d+)?$/.test(m))) ||
    best(models.filter((m) => /^gemini-[\d.]+-flash/.test(m) && !/image|tts|audio|live|embedding/.test(m))) ||
    FALLBACK_MODELS[1];
  setGeminiModel(pick);
  return pick;
}

function best(list: string[]) {
  const v = (m: string) => parseFloat(m.match(/gemini-([\d.]+)/)?.[1] ?? "0");
  return [...list].sort((a, b) => v(b) - v(a) || a.length - b.length)[0];
}

/** Vérifie la clé et mémorise le modèle choisi. */
export async function testGeminiKey(key: string) {
  return pickModel(key);
}

export async function analyzeMealGemini(key: string, dataUrl: string, hint?: string): Promise<MealAnalysis> {
  const data = dataUrl.replace(/^data:[^;]+;base64,/, "");
  let model = getGeminiModel() ?? (await pickModel(key).catch(() => FALLBACK_MODELS[0]));
  const request = (withSchema: boolean) =>
    JSON.stringify({
      contents: [{ role: "user", parts: [{ inline_data: { mime_type: "image/jpeg", data } }, { text: promptWithHint(hint) }] }],
      generationConfig: { responseMimeType: "application/json", ...(withSchema ? { responseSchema: RESPONSE_SCHEMA } : {}), temperature: 0.2 },
    });

  let { res, body } = await call(key, `models/${model}:generateContent`, { method: "POST", body: request(true) });
  if (res.status === 404) {
    // Modèle retiré ou renommé : on en rechoisit un et on réessaie.
    model = await pickModel(key);
    ({ res, body } = await call(key, `models/${model}:generateContent`, { method: "POST", body: request(true) }));
  }
  if (res.status === 400 && /schema/i.test(body.error?.message ?? "")) {
    // Format de schéma non accepté par ce modèle : JSON simple, validé ci-dessous.
    ({ res, body } = await call(key, `models/${model}:generateContent`, { method: "POST", body: request(false) }));
  }
  if (!res.ok) throw toError(res.status, body);

  const out = body as {
    promptFeedback?: { blockReason?: string };
    candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  };
  if (out.promptFeedback?.blockReason) throw new VisionError("Gemini a refusé cette photo. Essaie une autre photo ou la saisie manuelle.");
  const cand = out.candidates?.[0];
  const text = (cand?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  if (!text) throw new VisionError(cand?.finishReason === "SAFETY" ? "Gemini a refusé cette photo." : "Réponse vide de Gemini. Réessaie.");
  return normalize(text);
}

/** Lecture tolérante du JSON renvoyé (nombres en texte, champ manquant…). */
function normalize(text: string): MealAnalysis {
  let json: { items?: unknown[]; notes?: unknown };
  try {
    json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new VisionError("Réponse illisible de Gemini. Réessaie.");
  }
  const num = (v: unknown) => {
    const x = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", "."));
    return Number.isFinite(x) && x >= 0 ? x : 0;
  };
  const items = (Array.isArray(json.items) ? json.items : [])
    .map((raw) => {
      const i = raw as Record<string, unknown>;
      const confidence = i.confidence === "faible" || i.confidence === "elevee" ? i.confidence : "moyenne";
      return { name: String(i.name ?? "Aliment").trim(), grams: num(i.grams), kcal: num(i.kcal), protein: num(i.protein), carbs: num(i.carbs), fat: num(i.fat), confidence } as MealAnalysis["items"][number];
    })
    .filter((i) => i.grams > 0);
  return { items, notes: typeof json.notes === "string" ? json.notes : "" };
}
