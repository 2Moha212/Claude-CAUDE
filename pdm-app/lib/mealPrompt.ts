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
  myFoods?: string[]; // aliments perso de l'utilisateur, valeurs / 100 g et portion habituelle
}

export function chatPrompt(message: string, ctx: ChatContext) {
  return `Tu es l'assistant nutrition d'une app de prise de masse (objectif : prendre du muscle en limitant le gras).
Contexte du jour (${ctx.today}) : objectif ${Math.round(ctx.targets.kcal)} kcal, P ${Math.round(ctx.targets.protein)} g, G ${Math.round(ctx.targets.carbs)} g, L ${Math.round(ctx.targets.fat)} g.
Il reste ${Math.round(ctx.left.kcal)} kcal, P ${Math.round(ctx.left.protein)} g, G ${Math.round(ctx.left.carbs)} g, L ${Math.round(ctx.left.fat)} g.
Déjà mangé aujourd'hui : ${ctx.eatenToday.length ? ctx.eatenToday.join(", ") : "rien"}.
${ctx.myFoods?.length ? `Aliments perso de l'utilisateur (utilise EXACTEMENT ces valeurs et ce nom s'il en parle ; portion habituelle si pas de quantité) :\n${ctx.myFoods.join("\n")}\n` : ""}
Message de l'utilisateur : « ${message} »

Règles :
- S'il décrit ce qu'il a mangé ou bu, remplis "items" : un élément par aliment, poids en grammes (ou ml pour un liquide, 1 ml ≈ 1 g), kcal et macros pour ce poids (valeurs type CIQUAL ou étiquette standard).
- Portions par défaut si rien n'est précisé : 1 scoop/dose de whey = 30 g ; 1 cuillère à soupe = 15 g ; 1 verre = 200 ml ; 1 œuf = 60 g ; 1 banane = 120 g ; 1 tranche de pain = 35 g ; une assiette de pâtes/riz cuits = 250 g.
- S'il pose une question (ce qu'il lui reste, une idée de repas, etc.), laisse "items" vide et réponds dans "reply" avec les chiffres du contexte.
- "reply" : 1 à 3 phrases, en tutoyant ; s'il a mangé quelque chose, résume (ex. « +24 g de protéines, il t'en reste 80 g »).
- "notes" : hypothèses de portion si tu as dû deviner, sinon chaîne vide.`;
}

// ---------- Produit (étiquette ou nom/marque) ----------
export const ProductSchema = z.object({
  name: z.string().describe("Nom commercial court, avec la marque (ex. « Skyr nature Siggi's »)"),
  generic: z.string().describe("Nom générique simple en français (ex. « skyr nature », « blanc de poulet », « pâtes »)"),
  category: z.enum(["proteines", "feculents", "legumes", "fruits", "laitiers", "matieres_grasses", "epicerie", "petit_dej", "plats", "snacks", "sucre", "boissons", "autre"]),
  quantity: z.number().describe("Contenance de l'emballage dans l'unité choisie (ex. 450 pour 450 g, 6 pour 6 œufs)"),
  unit: z.enum(["g", "ml", "piece"]),
  gramsPerUnit: z.number().describe("Si unit = piece : poids d'une pièce en g, sinon 0"),
  kcal100: z.number().describe("kcal pour 100 g/ml (valeur de l'étiquette si lisible)"),
  protein100: z.number(),
  carbs100: z.number(),
  fat100: z.number(),
  priceEstimate: z.number().describe("Prix indicatif en France en euros pour cet emballage"),
  ideas: z.array(z.string()).describe("2 ou 3 idées de repas rapides avec ce produit, adaptées à une prise de masse"),
});
export type ProductInfo = z.infer<typeof ProductSchema>;

export function productPrompt(text: string) {
  return `Identifie ce produit alimentaire ${text ? `(« ${text} »)` : "à partir de la photo de son emballage / étiquette"}.
- Si l'étiquette nutritionnelle est lisible, recopie ses valeurs pour 100 g ou 100 ml ; sinon donne des valeurs moyennes fiables pour ce produit.
- Contenance : celle de l'emballage (lue sur la photo ou format le plus courant). Œufs, yaourts, barres… : unit = "piece" avec le poids d'une pièce.
- Réponds en français.`;
}

// ---------- Idées de repas à partir du frigo ----------
export const RecipesSchema = z.object({
  recipes: z.array(
    z.object({
      name: z.string(),
      minutes: z.number(),
      ingredients: z.array(z.object({ name: z.string(), grams: z.number() })),
      kcal: z.number(),
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
      steps: z.string().describe("Préparation en 2 ou 3 phrases"),
    }),
  ),
});
export type RecipesResult = z.infer<typeof RecipesSchema>;

export function recipesPrompt(stock: string[], left: { kcal: number; protein: number; carbs: number; fat: number }, meal: string) {
  return `Propose 3 idées de ${meal} pour une prise de masse propre, faisables avec ce qu'il y a dans le frigo/placards (sel, poivre, épices et eau supposés disponibles) :
${stock.join("\n")}
Il reste à manger aujourd'hui : ${Math.round(left.kcal)} kcal, ${Math.round(left.protein)} g de protéines, ${Math.round(left.carbs)} g de glucides, ${Math.round(left.fat)} g de lipides.
Chaque repas doit viser environ ${Math.round(Math.min(Math.max(left.kcal, 400), 950))} kcal et être riche en protéines. Donne les grammes de chaque ingrédient et les macros totales du repas. Réponds en français.`;
}

export class VisionError extends Error {}
