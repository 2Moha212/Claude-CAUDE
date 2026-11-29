import { FOODS, matchFood } from "./foods";

export interface ScanItem {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: "faible" | "moyenne" | "elevee";
}

export interface ScanResult {
  items: ScanItem[];
  notes: string;
  provider: "demo";
}

/**
 * Mode démo du scanner (version statique, sans serveur ni clé API) :
 * renvoie une assiette type plausible, choisie selon le contenu de la photo, à ajuster avant validation.
 */
export function demoAnalysis(base64: string): ScanResult {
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
    notes: "Mode démo : l'analyse automatique n'est pas disponible dans la version en ligne. Cette assiette est un exemple : corrige les aliments et grammages avant de valider.",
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
