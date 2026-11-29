import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { FOODS, matchFood } from "./foods";

export const MealAnalysisSchema = z.object({
  items: z.array(
    z.object({
      name: z.string().describe("Nom de l'aliment en français"),
      grams: z.number().describe("Grammage estimé dans l'assiette"),
      kcal: z.number(),
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
      confidence: z.enum(["faible", "moyenne", "elevee"]),
    }),
  ),
  notes: z.string().describe("Remarque courte (sauce cachée, huile de cuisson, doute sur la portion…)"),
});

export type MealAnalysis = z.infer<typeof MealAnalysisSchema>;
export interface AnalysisResult extends MealAnalysis {
  provider: "anthropic" | "openai" | "demo";
  model?: string;
}

const PROMPT = `Tu es un nutritionniste. Analyse la photo de ce repas.
- Identifie chaque aliment visible séparément (féculent, protéine, légumes, sauce, matière grasse de cuisson probable).
- Estime le grammage de chaque aliment tel que servi (cuit si cuit), en t'aidant de la taille de l'assiette et des couverts.
- Donne pour chaque aliment les calories, protéines, glucides et lipides correspondant à ce grammage (valeurs type table CIQUAL).
- Si un élément n'est pas comestible ou n'est pas un repas, renvoie une liste vide et explique-le dans notes.
Réponds en français.`;

export function aiProvider(): "anthropic" | "openai" | null {
  const key = process.env.AI_API_KEY?.trim();
  if (!key) return null;
  const forced = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (forced === "anthropic" || forced === "openai") return forced;
  return key.startsWith("sk-ant-") ? "anthropic" : "openai";
}

type MediaType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

export async function analyzeMealImage(base64: string, mediaType: MediaType): Promise<AnalysisResult> {
  const provider = aiProvider();
  if (provider === "anthropic") return analyzeWithClaude(base64, mediaType);
  if (provider === "openai") return analyzeWithOpenAI(base64, mediaType);
  return demoAnalysis(base64);
}

async function analyzeWithClaude(base64: string, mediaType: MediaType): Promise<AnalysisResult> {
  const model = process.env.AI_MODEL?.trim() || "claude-opus-5-5";
  const client = new Anthropic({ apiKey: process.env.AI_API_KEY });
  const response = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    // Si le modèle décline la requête, l'API la relance automatiquement sur un modèle de repli.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(MealAnalysisSchema) },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
          { type: "text", text: PROMPT },
        ],
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("L'analyse a été refusée par le modèle. Essaie une autre photo.");
  if (!response.parsed_output) throw new Error("Réponse de l'IA illisible. Réessaie.");
  return { ...response.parsed_output, provider: "anthropic", model };
}

async function analyzeWithOpenAI(base64: string, mediaType: MediaType): Promise<AnalysisResult> {
  const model = process.env.AI_MODEL?.trim() || "gpt-4o";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `${PROMPT}\nRéponds uniquement en JSON : {"items":[{"name":string,"grams":number,"kcal":number,"protein":number,"carbs":number,"fat":number,"confidence":"faible"|"moyenne"|"elevee"}],"notes":string}`,
            },
            { type: "image_url", image_url: { url: `data:${mediaType};base64,${base64}` } },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI a répondu ${res.status} : ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = MealAnalysisSchema.safeParse(JSON.parse(data.choices?.[0]?.message?.content ?? "{}"));
  if (!parsed.success) throw new Error("Réponse de l'IA illisible. Réessaie.");
  return { ...parsed.data, provider: "openai", model };
}

/** Mode démo : renvoie une assiette type plausible (choisie selon la photo) pour tester le parcours sans clé API. */
function demoAnalysis(base64: string): AnalysisResult {
  const plates = [
    [
      ["Blanc de poulet", 150],
      ["Riz basmati (cru)", 80],
      ["Brocolis", 120],
      ["Huile d'olive", 8],
    ],
    [
      ["Pâtes (crues)", 100],
      ["Steak haché 5 %", 125],
      ["Sauce tomate", 120],
      ["Emmental râpé", 15],
    ],
    [
      ["Pavé de saumon", 130],
      ["Patate douce", 200],
      ["Haricots verts", 120],
    ],
    [
      ["Œufs", 120],
      ["Pain complet", 80],
      ["Avocat", 70],
    ],
  ] as const;
  let h = 0;
  for (let i = 0; i < base64.length; i += 997) h = (h * 31 + base64.charCodeAt(i)) >>> 0;
  const plate = plates[h % plates.length];
  return {
    provider: "demo",
    notes: "Mode démo : aucune clé AI_API_KEY renseignée, cette assiette est un exemple. Ajuste les aliments et grammages avant de valider.",
    items: plate.map(([name, grams]) => {
      const f = FOODS.find((x) => x.name === name) ?? matchFood(name)!;
      const r = grams / 100;
      return {
        name,
        grams,
        kcal: Math.round(f.kcal * r),
        protein: Math.round(f.protein * r * 10) / 10,
        carbs: Math.round(f.carbs * r * 10) / 10,
        fat: Math.round(f.fat * r * 10) / 10,
        confidence: "moyenne" as const,
      };
    }),
  };
}
