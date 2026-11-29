import { FOOD_BY_KEY, type Food } from "./foods";

export interface Recipe {
  id: string;
  name: string;
  meal: ("petit_dej" | "dejeuner" | "collation" | "diner")[];
  minutes: number;
  /** grammes (ou ml) pour une portion */
  ingredients: { key: string; grams: number; optional?: boolean }[];
  steps: string;
}

export const RECIPES: Recipe[] = [
  {
    id: "bowl-poulet-riz",
    name: "Bowl poulet, riz & brocolis",
    meal: ["dejeuner", "diner"],
    minutes: 20,
    ingredients: [
      { key: "poulet", grams: 160 },
      { key: "riz", grams: 100 },
      { key: "brocolis", grams: 150 },
      { key: "huile_olive", grams: 10 },
    ],
    steps: "Cuire le riz. Poêler le poulet en dés avec l'huile, ajouter les brocolis cuits vapeur.",
  },
  {
    id: "porridge-pdm",
    name: "Porridge PDM banane & beurre de cacahuète",
    meal: ["petit_dej", "collation"],
    minutes: 5,
    ingredients: [
      { key: "flocons_avoine", grams: 90 },
      { key: "lait", grams: 300 },
      { key: "banane", grams: 120 },
      { key: "beurre_cacahuete", grams: 20 },
      { key: "whey", grams: 30, optional: true },
    ],
    steps: "Chauffer avoine + lait 3 min, ajouter la banane écrasée, le beurre de cacahuète et la whey hors du feu.",
  },
  {
    id: "omelette-pdt",
    name: "Omelette & pommes de terre sautées",
    meal: ["petit_dej", "dejeuner", "diner"],
    minutes: 20,
    ingredients: [
      { key: "oeufs", grams: 240 },
      { key: "pommes_de_terre", grams: 300 },
      { key: "emmental", grams: 20, optional: true },
      { key: "huile_olive", grams: 10 },
      { key: "oignon", grams: 50, optional: true },
    ],
    steps: "Faire sauter les pommes de terre en cubes, ajouter l'oignon puis les œufs battus et le fromage.",
  },
  {
    id: "pates-bolo",
    name: "Pâtes bolognaise maison",
    meal: ["dejeuner", "diner"],
    minutes: 20,
    ingredients: [
      { key: "pates", grams: 110 },
      { key: "boeuf_hache5", grams: 150 },
      { key: "sauce_tomate", grams: 150 },
      { key: "oignon", grams: 50, optional: true },
      { key: "emmental", grams: 20, optional: true },
    ],
    steps: "Cuire les pâtes. Revenir oignon + viande, ajouter la sauce tomate, mijoter 10 min.",
  },
  {
    id: "salade-thon-pdt",
    name: "Salade thon, pommes de terre & haricots verts",
    meal: ["dejeuner", "diner"],
    minutes: 15,
    ingredients: [
      { key: "thon", grams: 140 },
      { key: "pommes_de_terre", grams: 300 },
      { key: "haricots_verts", grams: 150 },
      { key: "oeufs", grams: 60, optional: true },
      { key: "huile_olive", grams: 10 },
    ],
    steps: "Cuire pommes de terre et haricots, laisser tiédir, mélanger avec le thon et l'huile.",
  },
  {
    id: "skyr-bowl",
    name: "Skyr bowl fruits rouges & amandes",
    meal: ["petit_dej", "collation"],
    minutes: 3,
    ingredients: [
      { key: "skyr", grams: 250 },
      { key: "fruits_rouges", grams: 100 },
      { key: "flocons_avoine", grams: 40 },
      { key: "amandes", grams: 20, optional: true },
      { key: "miel", grams: 10, optional: true },
    ],
    steps: "Tout mélanger dans un bol.",
  },
  {
    id: "wrap-poulet",
    name: "Wraps poulet, poivrons & fromage",
    meal: ["dejeuner", "diner"],
    minutes: 15,
    ingredients: [
      { key: "tortilla", grams: 120 },
      { key: "poulet", grams: 140 },
      { key: "poivron", grams: 100 },
      { key: "mozzarella", grams: 40, optional: true },
      { key: "huile_olive", grams: 5 },
    ],
    steps: "Poêler poulet et poivrons en lamelles, garnir les tortillas, rouler et dorer 1 min.",
  },
  {
    id: "dahl-lentilles",
    name: "Dahl de lentilles & riz",
    meal: ["dejeuner", "diner"],
    minutes: 25,
    ingredients: [
      { key: "lentilles", grams: 90 },
      { key: "riz", grams: 60 },
      { key: "tomate", grams: 150 },
      { key: "oignon", grams: 60 },
      { key: "creme_legere", grams: 30, optional: true },
    ],
    steps: "Cuire les lentilles 20 min avec oignon et tomates, épices au choix, servir avec le riz.",
  },
  {
    id: "saumon-patate-douce",
    name: "Saumon, patate douce & épinards",
    meal: ["dejeuner", "diner"],
    minutes: 25,
    ingredients: [
      { key: "saumon", grams: 150 },
      { key: "patate_douce", grams: 250 },
      { key: "epinards", grams: 100 },
    ],
    steps: "Patate douce en cubes au four 20 min, saumon à la poêle 4 min par face, épinards tombés.",
  },
  {
    id: "toasts-oeufs-avocat",
    name: "Toasts œufs & avocat",
    meal: ["petit_dej", "collation"],
    minutes: 10,
    ingredients: [
      { key: "pain_complet", grams: 100 },
      { key: "oeufs", grams: 120 },
      { key: "avocat", grams: 70, optional: true },
    ],
    steps: "Griller le pain, œufs au plat ou brouillés, avocat écrasé.",
  },
  {
    id: "shake-masse",
    name: "Shake de masse maison",
    meal: ["collation", "petit_dej"],
    minutes: 3,
    ingredients: [
      { key: "lait", grams: 400 },
      { key: "flocons_avoine", grams: 60 },
      { key: "banane", grams: 120 },
      { key: "whey", grams: 30 },
      { key: "beurre_cacahuete", grams: 15, optional: true },
    ],
    steps: "Mixer le tout 30 secondes.",
  },
  {
    id: "semoule-poulet-courgette",
    name: "Semoule, poulet & courgettes",
    meal: ["dejeuner", "diner"],
    minutes: 15,
    ingredients: [
      { key: "semoule", grams: 90 },
      { key: "poulet", grams: 150 },
      { key: "courgette", grams: 200 },
      { key: "huile_olive", grams: 10 },
    ],
    steps: "Gonfler la semoule à l'eau bouillante, poêler poulet et courgettes.",
  },
  {
    id: "dinde-pates-epinards",
    name: "Pâtes à la dinde, crème & épinards",
    meal: ["dejeuner", "diner"],
    minutes: 20,
    ingredients: [
      { key: "pates", grams: 100 },
      { key: "dinde", grams: 150 },
      { key: "epinards", grams: 100 },
      { key: "creme_legere", grams: 50 },
    ],
    steps: "Cuire les pâtes, poêler la dinde, ajouter épinards et crème, mélanger.",
  },
  {
    id: "fromage-blanc-pomme",
    name: "Fromage blanc, pomme & flocons",
    meal: ["collation"],
    minutes: 2,
    ingredients: [
      { key: "fromage_blanc", grams: 250 },
      { key: "pomme", grams: 150 },
      { key: "flocons_avoine", grams: 30 },
      { key: "miel", grams: 10, optional: true },
    ],
    steps: "Couper la pomme, mélanger avec le reste.",
  },
  {
    id: "pois-chiches-curry",
    name: "Curry de pois chiches, œufs & riz",
    meal: ["dejeuner", "diner"],
    minutes: 20,
    ingredients: [
      { key: "pois_chiches", grams: 200 },
      { key: "riz", grams: 70 },
      { key: "tomate", grams: 150 },
      { key: "oeufs", grams: 120 },
      { key: "oignon", grams: 50, optional: true },
    ],
    steps: "Mijoter pois chiches, tomates et oignon avec du curry, ajouter les œufs durs, servir avec le riz.",
  },
  {
    id: "jambon-pdt-haricots",
    name: "Assiette jambon, purée & haricots verts",
    meal: ["dejeuner", "diner"],
    minutes: 20,
    ingredients: [
      { key: "jambon", grams: 120 },
      { key: "pommes_de_terre", grams: 300 },
      { key: "haricots_verts", grams: 150 },
      { key: "lait", grams: 50, optional: true },
    ],
    steps: "Écraser les pommes de terre cuites avec le lait, servir avec jambon et haricots.",
  },
];

export function foodOf(key: string): Food | undefined {
  return FOOD_BY_KEY.get(key);
}
