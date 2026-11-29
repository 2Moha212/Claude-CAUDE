import { z } from "zod";

// Consigne et format de réponse communs aux fournisseurs d'analyse photo (Gemini, Claude).

export const MealSchema = z.object({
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

export type MealAnalysis = z.infer<typeof MealSchema>;

export const MEAL_PROMPT = `Tu es nutritionniste du sport. Analyse la photo de ce repas pour un suivi de prise de masse.
- Liste chaque aliment visible séparément (féculent, source de protéines, légumes, sauce, fromage, pain, boisson…).
- Estime le poids de chaque aliment tel que servi (cuit s'il est cuit) à partir de la taille de l'assiette, des couverts et des proportions habituelles. Une assiette plate standard fait environ 26 cm.
- Ajoute une ligne « Huile / matière grasse de cuisson » si l'aspect le suggère (poêlé, frit, rôti), même si elle n'est pas visible.
- Calcule kcal, protéines, glucides et lipides pour chaque poids estimé, avec des valeurs de référence type table CIQUAL (aliments cuits).
- S'il ne s'agit pas d'un repas, renvoie une liste vide et explique pourquoi dans notes.
Réponds en français.`;

export const promptWithHint = (hint?: string) => (hint?.trim() ? `${MEAL_PROMPT}\nPrécision de l'utilisateur : ${hint.trim()}` : MEAL_PROMPT);

export const ChatSchema = MealSchema.extend({
  reply: z.string().describe("Réponse courte et sympa en français (1 à 3 phrases), tutoiement"),
});
export type ChatAnalysis = z.infer<typeof ChatSchema>;

export interface ChatContext {
  today: string;
  mealType: string;
  left: { kcal: number; protein: number; carbs: number; fat: number };
  targets: { kcal: number; protein: number; carbs: number; fat: number };
  eatenToday: string[];
}

export function chatPrompt(message: string, ctx: ChatContext) {
  return `Tu es l'assistant nutrition d'une app de prise de masse (objectif : prendre du muscle en limitant le gras).
Contexte du jour (${ctx.today}) : objectif ${Math.round(ctx.targets.kcal)} kcal, P ${Math.round(ctx.targets.protein)} g, G ${Math.round(ctx.targets.carbs)} g, L ${Math.round(ctx.targets.fat)} g.
Il reste ${Math.round(ctx.left.kcal)} kcal, P ${Math.round(ctx.left.protein)} g, G ${Math.round(ctx.left.carbs)} g, L ${Math.round(ctx.left.fat)} g.
Déjà mangé aujourd'hui : ${ctx.eatenToday.length ? ctx.eatenToday.join(", ") : "rien"}.

Message de l'utilisateur : « ${message} »

Règles :
- S'il décrit ce qu'il a mangé ou bu, remplis "items" : un élément par aliment, poids en grammes (ou ml pour un liquide, 1 ml ≈ 1 g), kcal et macros pour ce poids (valeurs type CIQUAL ou étiquette standard).
- Portions par défaut si rien n'est précisé : 1 scoop/dose de whey = 30 g ; 1 cuillère à soupe = 15 g ; 1 verre = 200 ml ; 1 œuf = 60 g ; 1 banane = 120 g ; 1 tranche de pain = 35 g ; une assiette de pâtes/riz cuits = 250 g.
- S'il pose une question (ce qu'il lui reste, une idée de repas, etc.), laisse "items" vide et réponds dans "reply" avec les chiffres du contexte.
- "reply" : 1 à 3 phrases, en tutoyant ; s'il a mangé quelque chose, résume (ex. « +24 g de protéines, il t'en reste 80 g »).
- "notes" : hypothèses de portion si tu as dû deviner, sinon chaîne vide.`;
}

export class VisionError extends Error {}
