"use client";

import { useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { aiJSON, hasAi } from "@/lib/ai";
import { RecipesSchema, recipesPrompt, type RecipesResult } from "@/lib/mealPrompt";
import { addFoodEntries } from "@/lib/actions/nutrition";
import { guessMealType, MEAL_TYPES } from "@/lib/nutrition";
import type { PantryItem } from "@/lib/types";
import { MacroPills } from "./ui";

/** Idées de repas générées par l'IA à partir du stock réel et de ce qu'il reste à manger. */
export default function AiRecipes({ pantry, left }: { pantry: PantryItem[]; left: { kcal: number; protein: number; carbs: number; fat: number } }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<{ data: RecipesResult; provider: string } | null>(null);
  const [eaten, setEaten] = useState<string[]>([]);
  if (!hasAi()) return null;

  async function ask() {
    setBusy(true);
    setError(null);
    try {
      const stock = pantry
        .filter((p) => p.quantity > 0)
        .map((p) => `- ${p.name} : ${Math.round(p.quantity)} ${p.unit === "piece" ? "pièce(s)" : p.unit}`);
      const meal = MEAL_TYPES[guessMealType()].toLowerCase();
      setRes(await aiJSON(recipesPrompt(stock, left, meal), RecipesSchema));
    } catch (e) {
      setError(e instanceof Error ? e.message : "IA indisponible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button className="btn-ghost w-full border-accent/50" disabled={busy} onClick={ask}>
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} className="text-accent" />}
        {busy ? "L'IA regarde ton frigo…" : res ? "Autres idées de l'IA" : "✨ Idées de l'IA avec mon frigo"}
      </button>
      {error && <p className="text-xs text-warn">{error}</p>}
      {res?.data.recipes.map((r) => (
        <article key={r.name} className="card space-y-2 border-accent/30">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold leading-tight">{r.name}</h3>
            <span className="chip shrink-0 text-[10px]">
              <Sparkles size={10} /> {res.provider} · {r.minutes} min
            </span>
          </div>
          <MacroPills kcal={r.kcal} p={r.protein} c={r.carbs} f={r.fat} />
          <ul className="flex flex-wrap gap-1.5">
            {r.ingredients.map((i) => (
              <li key={i.name} className="chip">
                {i.name} {Math.round(i.grams)} g
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{r.steps}</p>
          <button
            className={eaten.includes(r.name) ? "btn-ghost w-full text-ok" : "btn-primary w-full"}
            disabled={eaten.includes(r.name)}
            onClick={async () => {
              await addFoodEntries({
                mealType: guessMealType(),
                source: "recette IA",
                items: [{ name: r.name, grams: r.ingredients.reduce((a, i) => a + i.grams, 0), kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat }],
              });
              setEaten((l) => [...l, r.name]);
            }}
          >
            <Check size={16} /> {eaten.includes(r.name) ? "Ajouté au journal" : "J'ai mangé ça"}
          </button>
        </article>
      ))}
    </div>
  );
}
