import { FOODS, type Food } from "./foods";
import type { ChatAnalysis } from "./mealPrompt";

// Lecture locale (sans IA, gratuite, hors ligne) d'une phrase comme « 1 scoop de whey avec 300 ml de lait et une banane ».

const NUMBERS: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, demi: 0.5, "demie": 0.5 };
const STOP = new Set(["de", "du", "des", "d", "la", "le", "les", "l", "un", "une", "avec", "et", "en", "a", "au", "aux", "j", "ai", "pris", "mange", "bu", "je", "me", "suis", "fait", "petit", "gros", "grosse", "bol", "assiette", "verre", "tasse", "portion", "morceau", "morceaux"]);

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, " ");

/** Meilleur aliment pour un morceau de phrase (mots en commun, priorité au nom le plus court et le plus précis). */
function findFood(words: string[], mine: Food[] = []): Food | undefined {
  if (words.length === 0) return undefined;
  let best: { f: Food; score: number } | undefined;
  for (const f of [...mine, ...FOODS]) {
    const fw = norm(`${f.name} ${f.key.replace(/_/g, " ")}`).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
    let score = 0;
    for (const w of words) {
      if (fw.includes(w)) score += 3;
      else if (fw.some((x) => x.startsWith(w) || w.startsWith(x))) score += 2;
    }
    if (score === 0) continue;
    score -= fw.length * 0.05; // nom court = plus générique
    if (f.key.startsWith("my:")) score += 1.5; // aliments perso prioritaires (« thon à la tomate » ≠ thon nature)
    if (!best || score > best.score) best = { f, score };
  }
  return best?.f;
}

/** `mine` : aliments perso mémorisés (prioritaires, portion habituelle par défaut). */
export function parseMealText(text: string, mine: Food[] = []): ChatAnalysis {
  const chunks = norm(text)
    .split(/,|;|\n|\+|\bet\b|\bavec\b|\bpuis\b/)
    .map((c) => c.trim())
    .filter(Boolean);
  const items: ChatAnalysis["items"] = [];
  const unknown: string[] = [];

  for (const chunk of chunks) {
    const m = chunk.match(/(\d+(?:[.,]\d+)?|\b(?:un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|demie?)\b)\s*(kg|g|gr|grammes?|cl|ml|l|litres?|scoops?|doses?|mesures?|cuilleres?|cas|cs|cac|tranches?|pieces?|x|verres?|bols?|pots?|canettes?|bouteilles?)?\b/);
    let qty = 1;
    let unit = "";
    if (m) {
      qty = NUMBERS[m[1]] ?? parseFloat(m[1].replace(",", "."));
      unit = m[2] ?? "";
    }
    if (/cuilleres? a cafe|\bcac\b/.test(chunk)) unit = "cac";
    const words = chunk
      .replace(m?.[0] ?? "", " ")
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !STOP.has(w) && !/^\d/.test(w) && !/^(scoops?|doses?|mesures?|cuilleres?|soupe|cafe|tranches?|pieces?|ml|cl|kg|gr?|grammes?|verres?|bols?|pots?|canettes?|bouteilles?)$/.test(w));
    const food = findFood(words, mine);
    if (!food) {
      if (words.length) unknown.push(words.join(" "));
      continue;
    }
    let grams: number;
    if (/^(g|gr|grammes?)$/.test(unit)) grams = qty;
    else if (unit === "kg") grams = qty * 1000;
    else if (unit === "ml") grams = qty;
    else if (unit === "cl") grams = qty * 10;
    else if (/^(l|litres?)$/.test(unit)) grams = qty * 1000;
    else if (/^(scoops?|doses?|mesures?)$/.test(unit)) grams = qty * 30;
    else if (unit === "cac") grams = qty * 5;
    else if (/^(cuilleres?|cas|cs)$/.test(unit)) grams = qty * 15;
    else if (/^(verres?)$/.test(unit)) grams = qty * 200;
    else if (/^(bols?)$/.test(unit)) grams = qty * 250;
    else if (/^(canettes?)$/.test(unit)) grams = qty * 330;
    else if (/^(bouteilles?)$/.test(unit)) grams = qty * 500;
    else if (/^(pots?)$/.test(unit)) grams = qty * (food.gramsPerUnit ?? 125);
    else if (/^(tranches?)$/.test(unit)) grams = qty * (food.gramsPerUnit && food.gramsPerUnit < 60 ? food.gramsPerUnit : 35);
    else if (/whey/.test(food.key) && !unit) grams = qty * 30; // « un scoop » implicite
    else if (food.category === "boissons" && !/^(g|gr|grammes?|ml|cl|l)/.test(unit)) grams = qty * (/soda|ice_tea|energisante|biere/.test(food.key) ? 330 : 250); // 1 canette / 1 verre
    else if (!m && !food.gramsPerUnit && ["matieres_grasses", "sucre", "epicerie"].includes(food.category)) grams = 15; // sauce, sirop… : 1 cuillère
    else grams = qty * (food.gramsPerUnit ?? 100);
    const r = grams / 100;
    items.push({
      name: food.name,
      grams: Math.round(grams),
      kcal: food.kcal * r,
      protein: food.protein * r,
      carbs: food.carbs * r,
      fat: food.fat * r,
      confidence: m ? "moyenne" : "faible",
    });
  }

  const total = items.reduce((a, i) => ({ kcal: a.kcal + i.kcal, p: a.p + i.protein }), { kcal: 0, p: 0 });
  return {
    items,
    notes: unknown.length ? `Pas reconnu : ${unknown.join(", ")}. Ajoute-le avec « Ajout manuel ».` : "",
    reply: items.length
      ? `J'ai trouvé ${items.length} aliment${items.length > 1 ? "s" : ""} : ${Math.round(total.kcal)} kcal et ${Math.round(total.p)} g de protéines. Vérifie les quantités puis ajoute.`
      : "Je n'ai reconnu aucun aliment. Essaie par exemple « 1 scoop de whey et 300 ml de lait ».",
  };
}
