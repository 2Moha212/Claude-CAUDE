"use client";

// Clés API de l'utilisateur pour l'analyse photo : stockées uniquement dans ce navigateur
// (jamais dans le code, ni sur GitHub, ni dans les sauvegardes).

export type AiProvider = "gemini" | "claude";

const K = {
  claude: "pdm-anthropic-key",
  gemini: "pdm-gemini-key",
  preferred: "pdm-ai-provider",
  geminiModel: "pdm-gemini-model",
  geminiModels: "pdm-gemini-models",
  geminiTransport: "pdm-gemini-transport",
};

function read(k: string) {
  try {
    return localStorage.getItem(k) || null;
  } catch {
    return null;
  }
}
function write(k: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* stockage indisponible (navigation privée) */
  }
}

export const getKey = (p: AiProvider) => read(p === "claude" ? K.claude : K.gemini);
export const setKey = (p: AiProvider, v: string) => write(p === "claude" ? K.claude : K.gemini, v.trim());
export const clearKey = (p: AiProvider) => write(p === "claude" ? K.claude : K.gemini, null);

export const getPreferred = (): AiProvider => (read(K.preferred) === "claude" ? "claude" : "gemini");
export const setPreferred = (p: AiProvider) => write(K.preferred, p);

export const getGeminiModel = () => read(K.geminiModel);
export const setGeminiModel = (m: string) => {
  write(K.geminiModel, m);
  write(`${K.geminiModel}-at`, String(Date.now()));
};
/** Dernier modèle qui a répondu, s'il a servi il y a moins de 30 min (sinon on repart du meilleur). */
export function getRecentGeminiModel(): string | null {
  const at = Number(read(`${K.geminiModel}-at`) ?? 0);
  return Date.now() - at < 30 * 60_000 ? getGeminiModel() : null;
}
/** Modèles Gemini utilisables, du meilleur au plus léger (relais si l'un est saturé). */
export function getGeminiModels(): string[] {
  try {
    const v = JSON.parse(read(K.geminiModels) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export const setGeminiModels = (list: string[]) => write(K.geminiModels, JSON.stringify(list));

/** Fournisseur utilisé par le scanner : le préféré s'il a une clé, sinon l'autre, sinon null (mode démo). */
export function activeProvider(): { provider: AiProvider; key: string } | null {
  const pref = getPreferred();
  const other: AiProvider = pref === "gemini" ? "claude" : "gemini";
  const k1 = getKey(pref);
  if (k1) return { provider: pref, key: k1 };
  const k2 = getKey(other);
  return k2 ? { provider: other, key: k2 } : null;
}

export const maskKey = (k: string) => (k.length > 14 ? `${k.slice(0, 8)}…${k.slice(-4)}` : "••••");

/** Façon de joindre Gemini qui a marché sur cet appareil (en-tête, paramètre d'URL, ou Vertex AI express). */
export type GeminiTransport = "header" | "query" | "vertex";
export const getGeminiTransport = (): GeminiTransport | null => {
  const v = read(K.geminiTransport);
  return v === "header" || v === "query" || v === "vertex" ? v : null;
};
export const setGeminiTransport = (t: GeminiTransport) => write(K.geminiTransport, t);
