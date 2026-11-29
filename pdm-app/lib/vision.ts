"use client";

// Analyse photo d'un repas avec Claude, appelée directement depuis le navigateur avec la clé de l'utilisateur.
// Module chargé à la demande (import dynamique) pour ne pas alourdir les autres écrans.

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { ScanItem } from "./demoScan";

export const MODEL = "claude-opus-5-5";

const MealSchema = z.object({
  items: z.array(
    z.object({
      name: z.string().describe("Nom de l'aliment en français, précis (ex. « Riz basmati cuit », « Huile de cuisson »)"),
      grams: z.number().describe("Poids estimé tel que servi (cuit si cuit), en grammes"),
      kcal: z.number(),
      protein: z.number().describe("Protéines en g pour ce poids"),
      carbs: z.number().describe("Glucides en g pour ce poids"),
      fat: z.number().describe("Lipides en g pour ce poids"),
      confidence: z.enum(["faible", "moyenne", "elevee"]),
    }),
  ),
  notes: z.string().describe("Une phrase courte : hypothèses importantes (sauce, huile, portion cachée) ou pourquoi la liste est vide"),
});

const PROMPT = `Tu es nutritionniste du sport. Analyse la photo de ce repas pour un suivi de prise de masse.
- Liste chaque aliment visible séparément (féculent, source de protéines, légumes, sauce, fromage, pain, boisson…).
- Estime le poids de chaque aliment tel que servi (cuit s'il est cuit) à partir de la taille de l'assiette, des couverts et des proportions habituelles. Une assiette plate standard fait environ 26 cm.
- Ajoute une ligne « Huile / matière grasse de cuisson » si l'aspect le suggère (poêlé, frit, rôti), même si elle n'est pas visible.
- Calcule kcal, protéines, glucides et lipides pour chaque poids estimé, avec des valeurs de référence type table CIQUAL (aliments cuits).
- S'il ne s'agit pas d'un repas, renvoie une liste vide et explique pourquoi dans notes.
Réponds en français.`;

export class VisionError extends Error {}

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
            { type: "text", text: hint?.trim() ? `${PROMPT}\nPrécision de l'utilisateur : ${hint.trim()}` : PROMPT },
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

function toVisionError(e: unknown): VisionError {
  if (e instanceof VisionError) return e;
  if (e instanceof Anthropic.AuthenticationError) return new VisionError("Clé API refusée : vérifie-la dans Profil → Analyse photo.");
  if (e instanceof Anthropic.PermissionDeniedError) return new VisionError("Cette clé n'a pas accès au modèle (compte ou crédits ?).");
  if (e instanceof Anthropic.RateLimitError) return new VisionError("Trop de demandes ou crédits épuisés. Réessaie dans un instant.");
  if (e instanceof Anthropic.InternalServerError) return new VisionError("Service momentanément surchargé. Réessaie dans un instant.");
  if (e instanceof Anthropic.APIConnectionError) return new VisionError("Pas de connexion à l'API (réseau ?).");
  if (e instanceof Anthropic.APIError) return new VisionError(`Erreur de l'API (${e.status ?? "?"}) : ${e.message}`);
  return new VisionError(e instanceof Error ? e.message : "Analyse impossible.");
}
