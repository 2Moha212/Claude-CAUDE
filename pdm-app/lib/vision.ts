"use client";

// Analyse photo d'un repas avec Claude, appelée directement depuis le navigateur avec la clé de l'utilisateur.
// Module chargé à la demande (import dynamique) pour ne pas alourdir les autres écrans.

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ChatSchema, chatPrompt, MealSchema, promptWithHint, VisionError, type ChatAnalysis, type ChatContext } from "./mealPrompt";
import type { ScanItem } from "./demoScan";

export { VisionError };

export const MODEL = "claude-opus-5-5";



/** Vérifie la clé sans consommer de tokens. */
export async function testKey(apiKey: string) {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 0 });
  try {
    await client.models.retrieve(MODEL);
    return true;
  } catch (e) {
    throw toVisionError(e);
  }
}

export async function analyzeMeal(apiKey: string, dataUrl: string, hint?: string): Promise<{ items: ScanItem[]; notes: string }> {
  const base64 = dataUrl.replace(/^data:[^;]+;base64,/, "");
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: 90_000 });
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      // Si le modèle décline la requête, l'API la relance automatiquement sur un modèle de repli.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(MealSchema) },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: base64 } },
            { type: "text", text: promptWithHint(hint) },
          ],
        },
      ],
    });
    if (response.stop_reason === "refusal") throw new VisionError("L'analyse a été refusée pour cette photo. Essaie une autre photo ou la saisie manuelle.");
    if (!response.parsed_output) throw new VisionError("Réponse illisible. Réessaie.");
    return response.parsed_output;
  } catch (e) {
    throw toVisionError(e);
  }
}

/** Appel générique : texte (+ photo facultative) → objet validé par le schéma zod. */
export async function claudeJSON<T>(apiKey: string, prompt: string, schema: import("zod").ZodType<T>, photoDataUrl?: string): Promise<T> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: 90_000 });
  const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  if (photoDataUrl) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: photoDataUrl.replace(/^data:[^;]+;base64,/, "") } });
  content.push({ type: "text", text: prompt });
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(schema) },
      messages: [{ role: "user", content }],
    });
    if (response.stop_reason === "refusal") throw new VisionError("Claude a refusé cette demande.");
    if (!response.parsed_output) throw new VisionError("Réponse illisible. Réessaie.");
    return response.parsed_output as T;
  } catch (e) {
    throw toVisionError(e);
  }
}

/** Conversation en texte libre (coach) avec Claude. */
export async function claudeChat(apiKey: string, system: string, history: { role: "user" | "assistant"; text: string }[]): Promise<string> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: 90_000 });
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      system,
      messages: history.map((m) => ({ role: m.role, content: m.text })),
    });
    if (response.stop_reason === "refusal") throw new VisionError("Claude a refusé de répondre à cette question.");
    const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    if (!text) throw new VisionError("Réponse vide. Réessaie.");
    return text;
  } catch (e) {
    throw toVisionError(e);
  }
}

/** Chat nutrition avec Claude : description libre ou question (+ photo facultative) → aliments + réponse courte. */
export async function chatMealClaude(apiKey: string, message: string, ctx: ChatContext, photoDataUrl?: string): Promise<ChatAnalysis> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: 90_000 });
  const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  if (photoDataUrl) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: photoDataUrl.replace(/^data:[^;]+;base64,/, "") } });
  content.push({ type: "text", text: chatPrompt(message || "Voici la photo de ce que je mange.", ctx) });
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(ChatSchema) },
      messages: [{ role: "user", content }],
    });
    if (response.stop_reason === "refusal") throw new VisionError("Claude a refusé cette demande.");
    if (!response.parsed_output) throw new VisionError("Réponse illisible. Réessaie.");
    return response.parsed_output;
  } catch (e) {
    throw toVisionError(e);
  }
}

function toVisionError(e: unknown): VisionError {
  if (e instanceof VisionError) return e;
  if (e instanceof Anthropic.AuthenticationError) return new VisionError("Clé Claude refusée : vérifie-la dans Profil → Analyse photo.");
  if (e instanceof Anthropic.PermissionDeniedError) return new VisionError("Cette clé n'a pas accès au modèle (compte ou crédits ?).");
  if (e instanceof Anthropic.RateLimitError) return new VisionError("Trop de demandes ou crédits épuisés. Réessaie dans un instant.");
  if (e instanceof Anthropic.InternalServerError) return new VisionError("Service momentanément surchargé. Réessaie dans un instant.");
  if (e instanceof Anthropic.APIConnectionError) return new VisionError("Pas de connexion à l'API (réseau ?).");
  if (e instanceof Anthropic.APIError) return new VisionError(`Erreur de l'API (${e.status ?? "?"}) : ${e.message}`);
  return new VisionError(e instanceof Error ? e.message : "Analyse impossible.");
}
