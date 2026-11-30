"use client";

import { useState } from "react";
import { ChefHat, Check, RefreshCw, ShoppingCart } from "lucide-react";
import { planBatch } from "@/lib/batch";
import { addShopping } from "@/lib/actions/todo";
import { euro } from "@/lib/format";
import type { PantryItem } from "@/lib/types";
import { MacroPills } from "./ui";

/** Batch cooking du dimanche : 3 plats × N boîtes pour la semaine, liste de courses des manquants. */
export default function BatchCooking({ pantry, kcalTarget }: { pantry: PantryItem[]; kcalTarget: number }) {
  const [open, setOpen] = useState(false);
  const [portions, setPortions] = useState(4);
  const [skip, setSkip] = useState<string[]>([]);
  const [added, setAdded] = useState(false);
  const plan = open ? planBatch(pantry, kcalTarget, portions, skip) : null;

  return (
    <section className="card space-y-3 border-carbs/40" data-testid="batch">
      <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(!open)}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-carbs/20 text-carbs">
          <ChefHat size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Batch cooking de la semaine</span>
          <span className="block text-xs text-muted">1 h 30 le dimanche = tous tes déj&apos; et dîners prêts</span>
        </span>
        <span className="text-xs text-accent">{open ? "Fermer" : "Préparer"}</span>
      </button>

      {plan && (
        <>
          <div className="flex items-center gap-2 text-sm">
            <span className="flex-1 text-muted">Boîtes par plat</span>
            {[2, 3, 4, 5].map((n) => (
              <button key={n} className={`chip px-3 ${portions === n ? "border-accent text-accent" : ""}`} onClick={() => (setPortions(n), setAdded(false))}>
                {n}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">
            {plan.dishes.length * portions} repas de ~{plan.dishes[0]?.perPortion.kcal ?? 0} kcal · environ <b className="text-text">{euro(plan.totalCost)}</b> au total (
            {euro(plan.totalCost / Math.max(1, plan.dishes.length * portions))} / repas)
          </p>
          {plan.dishes.map((d) => (
            <article key={d.recipe.id} className="space-y-1.5 rounded-xl bg-surface-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold leading-tight">
                  {d.recipe.name} <span className="text-xs font-normal text-muted">× {d.portions}</span>
                </h3>
                <button className="flex shrink-0 items-center gap-1 text-[11px] text-muted" onClick={() => (setSkip([...skip, d.recipe.id]), setAdded(false))}>
                  <RefreshCw size={11} /> Autre
                </button>
              </div>
              <MacroPills kcal={d.perPortion.kcal} p={d.perPortion.protein} c={d.perPortion.carbs} f={d.perPortion.fat} />
              <p className="text-xs text-muted">{d.ingredients.map((i) => `${i.name} ${i.grams >= 1000 ? `${(i.grams / 1000).toFixed(1).replace(".", ",")} kg` : `${i.grams} g`}`).join(" · ")}</p>
            </article>
          ))}
          <div className="space-y-1">
            <p className="text-sm font-semibold">Ordre de préparation</p>
            <ol className="list-decimal space-y-0.5 pl-5 text-xs text-muted">
              {plan.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
          {plan.missing.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold">À acheter</p>
              <ul className="flex flex-wrap gap-1.5">
                {plan.missing.map((m) => (
                  <li key={m.key} className="chip">
                    {m.name} · {m.label}
                  </li>
                ))}
              </ul>
              <button
                className={added ? "btn-ghost w-full text-ok" : "btn-primary w-full"}
                disabled={added}
                onClick={async () => {
                  for (const m of plan.missing) await addShopping(m.name, m.label);
                  setAdded(true);
                }}
              >
                {added ? <Check size={16} /> : <ShoppingCart size={16} />} {added ? "Ajouté à ta liste de courses" : "Tout ajouter à la liste de courses"}
              </button>
            </div>
          ) : (
            <p className="text-sm text-accent">✅ Tu as tout ce qu&apos;il faut dans ton frigo.</p>
          )}
          {skip.length > 0 && (
            <button className="text-xs text-muted underline" onClick={() => setSkip([])}>
              Revenir aux premières propositions
            </button>
          )}
        </>
      )}
    </section>
  );
}
