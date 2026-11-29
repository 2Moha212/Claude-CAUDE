"use client";

// Clés API de l'utilisateur pour l'analyse photo : stockées uniquement dans ce navigateur
// (jamais dans le code, ni sur GitHub, ni dans les sauvegardes).

export type AiProvider = "gemini" | "claude";

const K = {
  claude: "pdm-anthropic-key",
  gemini: "pdm-gemini-key",
  preferred: "pdm-ai-provider",
  geminiModel: "pdm-gemini-model",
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
export const setGeminiModel = (m: string) => write(K.geminiModel, m);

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
