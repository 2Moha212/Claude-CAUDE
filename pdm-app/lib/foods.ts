// Base d'aliments courants (valeurs pour 100 g, telles qu'achetées : riz/pâtes crus, viandes crues).
import { EXTRA_ROWS } from "./foodsExtra";

// pricePerKg : prix moyen indicatif en France, utilisé si aucun prix d'achat n'est connu.

export interface Food {
  key: string;
  name: string;
  category: "proteines" | "feculents" | "legumes" | "fruits" | "laitiers" | "matieres_grasses" | "epicerie" | "petit_dej" | "plats" | "snacks" | "sucre" | "boissons";
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  unit: "g" | "ml" | "piece";
  gramsPerUnit?: number;
  pricePerKg: number;
}

export const CATEGORIES: Record<Food["category"] | "autre", string> = {
  proteines: "Protéines",
  feculents: "Féculents",
  legumes: "Légumes",
  fruits: "Fruits",
  laitiers: "Produits laitiers",
  matieres_grasses: "Matières grasses",
  epicerie: "Épicerie",
  petit_dej: "Petit-déjeuner",
  plats: "Plats & fast-food",
  snacks: "Snacks",
  sucre: "Produits sucrés",
  boissons: "Boissons",
  autre: "Autre",
};

export const FOODS: Food[] = [
  { key: "poulet", name: "Blanc de poulet", category: "proteines", kcal: 110, protein: 23, carbs: 0, fat: 1.5, unit: "g", pricePerKg: 11 },
  { key: "dinde", name: "Escalope de dinde", category: "proteines", kcal: 105, protein: 23, carbs: 0, fat: 1.2, unit: "g", pricePerKg: 12 },
  { key: "boeuf_hache5", name: "Steak haché 5 %", category: "proteines", kcal: 125, protein: 21, carbs: 0, fat: 5, unit: "g", pricePerKg: 13 },
  { key: "oeufs", name: "Œufs", category: "proteines", kcal: 140, protein: 12.5, carbs: 0.7, fat: 9.5, unit: "piece", gramsPerUnit: 60, pricePerKg: 5 },
  { key: "thon", name: "Thon au naturel (boîte)", category: "proteines", kcal: 110, protein: 25, carbs: 0, fat: 1, unit: "g", pricePerKg: 14 },
  { key: "saumon", name: "Pavé de saumon", category: "proteines", kcal: 200, protein: 20, carbs: 0, fat: 13, unit: "g", pricePerKg: 22 },
  { key: "jambon", name: "Jambon blanc", category: "proteines", kcal: 115, protein: 20, carbs: 1, fat: 3.5, unit: "g", pricePerKg: 12 },
  { key: "lentilles", name: "Lentilles (crues)", category: "feculents", kcal: 330, protein: 24, carbs: 50, fat: 1.5, unit: "g", pricePerKg: 3 },
  { key: "pois_chiches", name: "Pois chiches (conserve égouttée)", category: "feculents", kcal: 140, protein: 7, carbs: 18, fat: 2.5, unit: "g", pricePerKg: 3 },
  { key: "riz", name: "Riz basmati (cru)", category: "feculents", kcal: 355, protein: 8, carbs: 78, fat: 0.8, unit: "g", pricePerKg: 2.5 },
  { key: "pates", name: "Pâtes (crues)", category: "feculents", kcal: 355, protein: 12.5, carbs: 71, fat: 1.5, unit: "g", pricePerKg: 1.8 },
  { key: "flocons_avoine", name: "Flocons d'avoine", category: "feculents", kcal: 370, protein: 13.5, carbs: 59, fat: 7, unit: "g", pricePerKg: 2 },
  { key: "pommes_de_terre", name: "Pommes de terre", category: "feculents", kcal: 80, protein: 2, carbs: 17, fat: 0.1, unit: "g", pricePerKg: 1.5 },
  { key: "patate_douce", name: "Patate douce", category: "feculents", kcal: 86, protein: 1.6, carbs: 20, fat: 0.1, unit: "g", pricePerKg: 3 },
  { key: "pain_complet", name: "Pain complet", category: "feculents", kcal: 250, protein: 9, carbs: 45, fat: 3, unit: "g", pricePerKg: 4 },
  { key: "tortilla", name: "Tortillas de blé", category: "feculents", kcal: 310, protein: 8.5, carbs: 52, fat: 7, unit: "piece", gramsPerUnit: 60, pricePerKg: 6 },
  { key: "semoule", name: "Semoule (crue)", category: "feculents", kcal: 360, protein: 12, carbs: 73, fat: 1.5, unit: "g", pricePerKg: 2 },
  { key: "brocolis", name: "Brocolis", category: "legumes", kcal: 35, protein: 2.8, carbs: 4, fat: 0.4, unit: "g", pricePerKg: 3.5 },
  { key: "haricots_verts", name: "Haricots verts", category: "legumes", kcal: 30, protein: 1.8, carbs: 4, fat: 0.2, unit: "g", pricePerKg: 3 },
  { key: "courgette", name: "Courgette", category: "legumes", kcal: 17, protein: 1.2, carbs: 2.5, fat: 0.3, unit: "g", pricePerKg: 2.5 },
  { key: "tomate", name: "Tomates", category: "legumes", kcal: 18, protein: 0.9, carbs: 3, fat: 0.2, unit: "g", pricePerKg: 3 },
  { key: "oignon", name: "Oignon", category: "legumes", kcal: 40, protein: 1.1, carbs: 8, fat: 0.1, unit: "g", pricePerKg: 2 },
  { key: "epinards", name: "Épinards", category: "legumes", kcal: 23, protein: 2.9, carbs: 1.5, fat: 0.4, unit: "g", pricePerKg: 4 },
  { key: "poivron", name: "Poivron", category: "legumes", kcal: 28, protein: 1, carbs: 5, fat: 0.3, unit: "g", pricePerKg: 4 },
  { key: "banane", name: "Banane", category: "fruits", kcal: 90, protein: 1.1, carbs: 21, fat: 0.3, unit: "piece", gramsPerUnit: 120, pricePerKg: 2 },
  { key: "pomme", name: "Pomme", category: "fruits", kcal: 52, protein: 0.3, carbs: 12, fat: 0.2, unit: "piece", gramsPerUnit: 150, pricePerKg: 2.5 },
  { key: "fruits_rouges", name: "Fruits rouges surgelés", category: "fruits", kcal: 45, protein: 1, carbs: 8, fat: 0.4, unit: "g", pricePerKg: 7 },
  { key: "skyr", name: "Skyr nature", category: "laitiers", kcal: 62, protein: 11, carbs: 4, fat: 0.2, unit: "g", pricePerKg: 4.5 },
  { key: "fromage_blanc", name: "Fromage blanc 0 %", category: "laitiers", kcal: 47, protein: 7.5, carbs: 4, fat: 0.2, unit: "g", pricePerKg: 3 },
  { key: "lait", name: "Lait demi-écrémé", category: "laitiers", kcal: 46, protein: 3.3, carbs: 4.8, fat: 1.6, unit: "ml", pricePerKg: 1 },
  { key: "emmental", name: "Emmental râpé", category: "laitiers", kcal: 380, protein: 28, carbs: 0, fat: 29, unit: "g", pricePerKg: 10 },
  { key: "mozzarella", name: "Mozzarella", category: "laitiers", kcal: 250, protein: 18, carbs: 1, fat: 19, unit: "g", pricePerKg: 9 },
  { key: "whey", name: "Whey protéine", category: "epicerie", kcal: 380, protein: 78, carbs: 6, fat: 5, unit: "g", pricePerKg: 25 },
  { key: "huile_olive", name: "Huile d'olive", category: "matieres_grasses", kcal: 900, protein: 0, carbs: 0, fat: 100, unit: "ml", pricePerKg: 10 },
  { key: "beurre_cacahuete", name: "Beurre de cacahuète", category: "matieres_grasses", kcal: 600, protein: 25, carbs: 14, fat: 50, unit: "g", pricePerKg: 9 },
  { key: "amandes", name: "Amandes", category: "matieres_grasses", kcal: 600, protein: 21, carbs: 9, fat: 52, unit: "g", pricePerKg: 14 },
  { key: "avocat", name: "Avocat", category: "matieres_grasses", kcal: 160, protein: 2, carbs: 2, fat: 15, unit: "piece", gramsPerUnit: 140, pricePerKg: 6 },
  { key: "miel", name: "Miel", category: "epicerie", kcal: 320, protein: 0.3, carbs: 80, fat: 0, unit: "g", pricePerKg: 10 },
  { key: "sauce_tomate", name: "Sauce tomate", category: "epicerie", kcal: 45, protein: 1.5, carbs: 7, fat: 1, unit: "g", pricePerKg: 3 },
  { key: "creme_legere", name: "Crème légère 15 %", category: "laitiers", kcal: 165, protein: 3, carbs: 4, fat: 15, unit: "ml", pricePerKg: 5 },
];

// Base étendue (lib/foodsExtra.ts), ajoutée sans doublon de clé.
for (const [key, name, category, kcal, protein, carbs, fat, unit, gramsPerUnit, pricePerKg] of EXTRA_ROWS) {
  if (FOODS.some((f) => f.key === key)) continue;
  FOODS.push({ key, name, category: category as Food["category"], kcal, protein, carbs, fat, unit, ...(gramsPerUnit ? { gramsPerUnit } : {}), pricePerKg });
}

export const FOOD_BY_KEY = new Map(FOODS.map((f) => [f.key, f]));

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .trim();
}

/** Trouve l'aliment de référence le plus proche d'un nom libre (« poulet rôti » → poulet). */
export function matchFood(name: string): Food | undefined {
  const n = normalize(name);
  if (!n) return undefined;
  let best: { food: Food; score: number } | undefined;
  for (const f of FOODS) {
    const fn = normalize(f.name);
    const words = fn.split(" ").filter((w) => w.length > 2);
    let score = 0;
    if (fn === n) score = 100;
    else if (n.includes(fn) || fn.includes(n)) score = 50;
    else score = words.filter((w) => n.includes(w)).length * 10;
    if (normalize(f.key.replace(/_/g, " ")) === n) score = 100;
    if (score > 0 && (!best || score > best.score)) best = { food: f, score };
  }
  return best?.food;
}
