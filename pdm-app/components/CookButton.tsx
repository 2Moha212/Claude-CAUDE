"use client";

import { useState, useTransition } from "react";
import { Check, ChefHat } from "lucide-react";
import { cookIdea } from "@/lib/actions/pantry";
import { guessMealType } from "@/lib/nutrition";

export default function CookButton({ recipeId, ingredients, meal }: { recipeId: string; ingredients: { key: string; grams: number; pantryId?: number }[]; meal?: string }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button
      className={done ? "btn-ghost w-full text-ok" : "btn-primary w-full"}
      disabled={pending || done}
      onClick={() =>
        start(async () => {
          await cookIdea({ recipeId, ingredients, mealType: meal || guessMealType() });
          setDone(true);
        })
      }
    >
      {done ? (
        <>
          <Check size={16} /> Ajouté au journal, stock mis à jour
        </>
      ) : (
        <>
          <ChefHat size={16} /> {pending ? "…" : "J'ai mangé ça"}
        </>
      )}
    </button>
  );
}
