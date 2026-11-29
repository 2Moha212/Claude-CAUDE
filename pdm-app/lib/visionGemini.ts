"use client";

// Analyse photo d'un repas avec Gemini (Google), appelée directement depuis le navigateur avec la clé de l'utilisateur.
// L'offre gratuite de l'API Gemini suffit pour quelques repas par jour.

import { getGeminiModels, getGeminiTransport, getRecentGeminiModel, setGeminiModel, setGeminiModels, setGeminiTransport, type GeminiTransport } from "./aiKey";
import { chatPrompt, promptWithHint, VisionError, type ChatAnalysis, type ChatContext, type MealAnalysis } from "./mealPrompt";

const API = "https://generativelanguage.googleapis.com/v1beta";
const FALLBACK_MODELS = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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

const CHAT_SCHEMA = { ...RESPONSE_SCHEMA, properties: { ...RESPONSE_SCHEMA.properties, reply: { type: "STRING" } }, required: ["items", "notes", "reply"] };

interface GeminiError {
  error?: { code?: number; message?: string; status?: string; details?: { reason?: string }[] };
}

const VERTEX = "https://aiplatform.googleapis.com/v1/publishers/google";
const TIMEOUT_MS = 90_000;

/** URL et en-têtes selon la façon de joindre Gemini. */
function endpoint(t: GeminiTransport, key: string, path: string): { url: string; headers: Record<string, string> } | null {
  if (t === "vertex") {
    // Vertex AI « express » (clés « AQ.… » de Google Cloud) : pas de liste de modèles.
    if (!path.includes(":generateContent")) return null;
    return { url: `${VERTEX}/${path}?key=${encodeURIComponent(key)}`, headers: {} };
  }
  const url = `${API}/${path}`;
  if (t === "query") return { url: `${url}${url.includes("?") ? "&" : "?"}key=${encodeURIComponent(key)}`, headers: {} };
  return { url, headers: { "x-goog-api-key": key } };
}

function transportsFor(key: string): GeminiTransport[] {
  const order: GeminiTransport[] = key.startsWith("AQ.") ? ["header", "query", "vertex"] : ["header", "query"];
  const saved = getGeminiTransport();
  // (une ancienne mémorisation « vertex » est remise en dernier si l'API Gemini répond)
  return saved && order.includes(saved) ? [saved, ...order.filter((t) => t !== saved)] : order;
}

async function once(t: GeminiTransport, key: string, path: string, init?: RequestInit) {
  const ep = endpoint(t, key, path);
  if (!ep) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ep.url, { ...init, signal: ctrl.signal, headers: { "Content-Type": "application/json", ...ep.headers } });
    const body = (await res.json().catch(() => ({}))) as GeminiError & Record<string, unknown>;
    return { res, body };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Appel à Gemini en essayant plusieurs façons de le joindre (certains navigateurs ou types de clés n'en acceptent
 * qu'une) ; la première qui répond est retenue pour les fois suivantes.
 */
/** Vertex AI non activé sur le projet de la clé : cette voie est inutilisable, ce n'est pas la vraie erreur. */
const vertexDisabled = (body: GeminiError) => /has not been used|is disabled|SERVICE_DISABLED|Agent Platform API|aiplatform/i.test(`${body.error?.message ?? ""} ${body.error?.details?.map((d) => d.reason).join(" ") ?? ""}`);

async function call(key: string, path: string, init?: RequestInit) {
  const failures: { res: Response; body: GeminiError & Record<string, unknown>; t: GeminiTransport }[] = [];
  let netError = "";
  for (const t of transportsFor(key)) {
    try {
      const r = await once(t, key, path, init);
      if (!r) continue;
      if (t === "vertex" && !r.res.ok && vertexDisabled(r.body)) continue; // voie Vertex non activée : on l'ignore
      if (r.res.ok || ![400, 401, 403, 404].includes(r.res.status)) {
        setGeminiTransport(t);
        return r;
      }
      failures.push({ ...r, t });
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      netError = name === "AbortError" ? "délai dépassé" : e instanceof Error ? e.message : String(e);
    }
  }
  // On renvoie de préférence la réponse de l'API Gemini (la vraie erreur), pas celle de Vertex.
  const best = failures.find((f) => f.t !== "vertex") ?? failures[0];
  if (best) return best;
  throw new VisionError(`Impossible de joindre Gemini (${netError || "réseau"}). Lance « Diagnostic » dans Profil → Analyse photo et envoie-moi le résultat.`);
}

/** Diagnostic : teste chaque façon de joindre Gemini avec cette clé (liste des modèles + petite requête texte). */
export async function diagnoseGemini(key: string): Promise<string[]> {
  const lines: string[] = [`Clé : ${key.slice(0, 4)}… (${key.length} caractères)`];
  const fmt = (r: { res: Response; body: GeminiError } | null) =>
    !r ? "non applicable" : r.res.ok ? `OK (${r.res.status})` : `${r.res.status} ${r.body.error?.status ?? ""} — ${(r.body.error?.message ?? "").slice(0, 140)}`;
  const tiny = JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Réponds juste OK." }] }] });
  for (const t of ["header", "query", "vertex"] as GeminiTransport[]) {
    for (const [label, path, init] of [
      ["liste", "models?pageSize=50", undefined],
      ["texte (2.5-flash)", "models/gemini-2.5-flash:generateContent", { method: "POST", body: tiny }],
    ] as const) {
      try {
        const r = await once(t, key, path, init as RequestInit | undefined);
        lines.push(`${t} · ${label} : ${fmt(r)}`);
        if (r?.res.ok) setGeminiTransport(t);
      } catch (e) {
        lines.push(`${t} · ${label} : ÉCHEC RÉSEAU (${e instanceof Error ? `${e.name}: ${e.message}` : String(e)})`);
      }
    }
  }
  lines.push(`Navigateur : ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, "").slice(0, 120)}`);
  return lines;
}

function toError(status: number, body: GeminiError): VisionError {
  const msg = body.error?.message ?? "";
  const reason = body.error?.details?.map((d) => d.reason).join(" ") ?? "";
  if (/API_KEY_INVALID|API key not valid/i.test(msg + reason)) return new VisionError("Clé Gemini refusée. Crée une clé sur aistudio.google.com (bouton « Get API key ») et colle-la dans Profil → Analyse photo.");
  if (status === 429) return new VisionError("Quota gratuit Gemini atteint pour le moment (limite par minute ou par jour). Réessaie un peu plus tard.");
  if (status === 403 && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg + reason))
    return new VisionError("Cette clé appartient à un projet Google Cloud où l'API n'est pas activée. Crée plutôt une clé sur aistudio.google.com (rubrique « Get API key ») et colle-la dans Profil → Analyse photo.");
  if (status === 403) return new VisionError(`Accès refusé par Gemini : ${msg.slice(0, 200) || "clé ou pays non autorisé"}.`);
  if (status >= 500) return new VisionError("Gemini est saturé en ce moment (tous les modèles gratuits essayés). Réessaie dans quelques minutes, ou ajoute ton repas avec « Ajout manuel ».");
  return new VisionError(`Erreur Gemini (${status}) : ${msg.slice(0, 200) || "requête refusée"}`);
}

/**
 * Liste les modèles « Flash » utilisables avec cette clé, du meilleur au plus léger (les noms évoluent, on ne les code
 * pas en dur). Le premier sert par défaut, les suivants prennent le relais si Gemini est saturé.
 */
export async function pickModels(key: string): Promise<string[]> {
  let res: Response, body: GeminiError & Record<string, unknown>;
  try {
    ({ res, body } = await call(key, "models?pageSize=1000"));
  } catch (e) {
    if (key.startsWith("AQ.")) {
      // Clé Vertex AI : pas de liste de modèles, on part sur les noms connus.
      setGeminiModels(FALLBACK_MODELS.filter((m) => !m.includes("latest")));
      return getGeminiModels();
    }
    throw e;
  }
  if (!res.ok) {
    if (key.startsWith("AQ.") && [400, 401, 403].includes(res.status)) {
      setGeminiModels(FALLBACK_MODELS.filter((m) => !m.includes("latest")));
      return getGeminiModels();
    }
    throw toError(res.status, body);
  }
  const models = ((body as { models?: { name: string; supportedGenerationMethods?: string[] }[] }).models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((m) => !/image|tts|audio|live|embedding|thinking|exp/.test(m));
  const v = (m: string) => parseFloat(m.match(/gemini-([\d.]+)/)?.[1] ?? "0");
  const byVersion = (list: string[]) => [...list].sort((a, b) => v(b) - v(a) || a.length - b.length);
  const ordered = [
    ...["gemini-flash-latest"].filter((m) => models.includes(m)),
    ...byVersion(models.filter((m) => /^gemini-[\d.]+-flash(-\d+)?$/.test(m))),
    ...["gemini-flash-lite-latest"].filter((m) => models.includes(m)),
    ...byVersion(models.filter((m) => /^gemini-[\d.]+-flash-lite(-\d+)?$/.test(m))),
    ...byVersion(models.filter((m) => /^gemini-[\d.]+-flash/.test(m) && /preview/.test(m))),
  ];
  const list = [...new Set(ordered)].slice(0, 6);
  const final = list.length ? list : FALLBACK_MODELS;
  setGeminiModels(final);
  setGeminiModel(final[0]);
  return final;
}

export async function pickModel(key: string): Promise<string> {
  return (await pickModels(key))[0];
}

/** Vérifie la clé et mémorise le modèle choisi. */
export async function testGeminiKey(key: string) {
  await pickModels(key);
  // Petite requête texte : vérifie que la génération passe vraiment (clé, quota, pays, façon de joindre Gemini).
  await generate(key, [{ text: "Réponds juste OK." }], { type: "OBJECT", properties: { ok: { type: "STRING" } }, required: ["ok"] });
}

export async function analyzeMealGemini(key: string, dataUrl: string, hint?: string): Promise<MealAnalysis> {
  const data = dataUrl.replace(/^data:[^;]+;base64,/, "");
  const parts = [{ inline_data: { mime_type: "image/jpeg", data } }, { text: promptWithHint(hint) }];
  const json = await generate(key, parts, RESPONSE_SCHEMA);
  return normalize(json);
}

/** Chat nutrition : description libre (« un scoop de whey ») ou question → aliments + réponse courte. */
export async function chatMealGemini(key: string, message: string, ctx: ChatContext, photoDataUrl?: string): Promise<ChatAnalysis> {
  const parts: object[] = [];
  if (photoDataUrl) parts.push({ inline_data: { mime_type: "image/jpeg", data: photoDataUrl.replace(/^data:[^;]+;base64,/, "") } });
  parts.push({ text: chatPrompt(message || "Voici la photo de ce que je mange.", ctx) });
  const json = await generate(key, parts, CHAT_SCHEMA);
  const meal = normalize(json);
  let reply = "";
  try {
    const r = JSON.parse(json.replace(/^```(?:json)?\s*|\s*```$/g, "")).reply;
    reply = typeof r === "string" ? r : "";
  } catch {
    /* normalize a déjà validé le JSON */
  }
  return { ...meal, reply };
}

/** Conversation en texte libre (coach) : historique user/model + consigne système. */
export async function geminiChat(key: string, system: string, history: { role: "user" | "assistant"; text: string }[]): Promise<string> {
  const contents = history.map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] }));
  return generate(key, [], null, { contents, system });
}

/** Appel générique : texte (+ photo facultative) → JSON brut, avec le schéma Gemini fourni. */
export async function geminiJSON(key: string, prompt: string, schema: object, photoDataUrl?: string): Promise<unknown> {
  const parts: object[] = [];
  if (photoDataUrl) parts.push({ inline_data: { mime_type: "image/jpeg", data: photoDataUrl.replace(/^data:[^;]+;base64,/, "") } });
  parts.push({ text: prompt });
  const text = await generate(key, parts, schema);
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new VisionError("Réponse illisible de Gemini. Réessaie.");
  }
}

/** Appel generateContent avec relais entre modèles (saturation 5xx, quota 429, modèle disparu 404). Renvoie le texte JSON. */
async function generate(key: string, parts: object[], schema: object | null, opts: { contents?: object[]; system?: string } = {}): Promise<string> {
  const request = (withSchema: boolean) =>
    JSON.stringify({
      contents: opts.contents ?? [{ role: "user", parts }],
      ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
      generationConfig: schema
        ? { responseMimeType: "application/json", ...(withSchema ? { responseSchema: schema } : {}), temperature: 0.2 }
        : { temperature: 0.6 },
    });

  let models = getGeminiModels();
  if (models.length === 0) models = await pickModels(key).catch(() => FALLBACK_MODELS);
  // Le modèle qui a marché il y a peu passe en premier (évite de retomber sur un modèle saturé) ; après 30 min, retour au meilleur.
  const last = getRecentGeminiModel();
  if (last && models.includes(last)) models = [last, ...models.filter((m) => m !== last)];

  let refreshed = false;
  let lastError: { status: number; body: GeminiError } | null = null;
  for (let i = 0; i < models.length && i < 6; i++) {
    const model = models[i];
    for (let attempt = 0; attempt < 2; attempt++) {
      let { res, body } = await call(key, `models/${model}:generateContent`, { method: "POST", body: request(true) });
      if (res.status === 400 && /schema/i.test(body.error?.message ?? "")) {
        ({ res, body } = await call(key, `models/${model}:generateContent`, { method: "POST", body: request(false) }));
      }
      if (res.ok) {
        setGeminiModel(model);
        return responseText(body);
      }
      lastError = { status: res.status, body };
      if (res.status === 404 && !refreshed) {
        refreshed = true;
        models = await pickModels(key).catch(() => models.slice(i + 1));
        i = -1;
        break;
      }
      const busy = res.status >= 500 || res.status === 429 || res.status === 404;
      if (!busy) throw toError(res.status, body); // clé invalide, accès refusé… inutile d'insister
      if (attempt === 0 && res.status >= 500) await sleep(1500);
      else break;
    }
  }
  if (!lastError) throw new VisionError("Aucun modèle Gemini disponible pour cette clé.");
  if (lastError.status === 429) throw new VisionError("Quota gratuit Gemini atteint sur tous les modèles pour le moment. Réessaie un peu plus tard (le quota se recharge chaque minute et chaque jour).");
  throw toError(lastError.status >= 500 ? lastError.status : 503, lastError.body);
}

function responseText(body: unknown): string {
  const out = body as {
    promptFeedback?: { blockReason?: string };
    candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  };
  if (out.promptFeedback?.blockReason) throw new VisionError("Gemini a refusé cette photo. Essaie une autre photo ou la saisie manuelle.");
  const cand = out.candidates?.[0];
  const text = (cand?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  if (!text) throw new VisionError(cand?.finishReason === "SAFETY" ? "Gemini a refusé cette demande." : "Réponse vide de Gemini. Réessaie.");
  return text;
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
