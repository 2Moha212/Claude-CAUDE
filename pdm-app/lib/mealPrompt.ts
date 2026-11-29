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

export class VisionError extends Error {}
