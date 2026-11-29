"use client";

import type { z } from "zod";
import { activeProvider } from "./aiKey";

// Point d'entrée commun : le fournisseur choisi (Gemini gratuit ou Claude) renvoie un objet validé par le schéma zod.
// Le schéma Gemini est dérivé automatiquement du schéma zod (types simples : objets, tableaux, textes, nombres, listes).

type JsonSchema = { type?: string | string[]; properties?: Record<string, JsonSchema>; items?: JsonSchema; enum?: unknown[]; required?: string[]; description?: string; anyOf?: JsonSchema[] };

function toGemini(s: JsonSchema): object {
  const t = Array.isArray(s.type) ? s.type[0] : s.type;
  if (s.enum) return { type: "STRING", enum: s.enum.map(String) };
  if (t === "object")
    return {
      type: "OBJECT",
      properties: Object.fromEntries(Object.entries(s.properties ?? {}).map(([k, v]) => [k, toGemini(v)])),
      required: s.required ?? Object.keys(s.properties ?? {}),
    };
  if (t === "array") return { type: "ARRAY", items: toGemini(s.items ?? {}) };
  if (t === "number" || t === "integer") return { type: "NUMBER", ...(s.description ? { description: s.description } : {}) };
  if (t === "boolean") return { type: "BOOLEAN" };
  return { type: "STRING", ...(s.description ? { description: s.description } : {}) };
}

export function hasAi() {
  return !!activeProvider();
}

export async function aiJSON<T>(prompt: string, schema: z.ZodType<T>, photoDataUrl?: string): Promise<{ data: T; provider: string } | null> {
  const ai = activeProvider();
  if (!ai) return null;
  if (ai.provider === "gemini") {
    const [{ geminiJSON }, { z: zod }] = await Promise.all([import("./visionGemini"), import("zod")]);
    const json = await geminiJSON(ai.key, prompt, toGemini(zod.toJSONSchema(schema) as JsonSchema), photoDataUrl);
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      const { VisionError } = await import("./mealPrompt");
      throw new VisionError("Réponse incomplète de Gemini. Réessaie.");
    }
    return { data: parsed.data, provider: "Gemini" };
  }
  const { claudeJSON } = await import("./vision");
  return { data: await claudeJSON(ai.key, prompt, schema, photoDataUrl), provider: "Claude" };
}
