"use client";

import { useState } from "react";
import { Coins } from "lucide-react";
import { valueRanking } from "@/lib/batch";
import { euro } from "@/lib/format";
import type { PantryItem } from "@/lib/types";

const KEEP = ["proteines", "laitiers", "feculents", "petit_dej", "epicerie", "legumes"];

/** Quels aliments donnent le plus de protéines (ou de calories) pour 1 € ? */
export default function ValueRanking({ pantry }: { pantry: PantryItem[] }) {
  const [mode, setMode] = useState<"protein" | "kcal">("protein");
  const [all, setAll] = useState(false);
  const rows = valueRanking(pantry)
    .filter((r) => KEEP.includes(r.category) && (mode === "kcal" || (r.protein100 >= 8 && r.proteinShare >= 0.2)))
    .sort((a, b) => (mode === "protein" ? b.proteinPerEuro - a.proteinPerEuro : b.kcalPerEuro - a.kcalPerEuro));
  const shown = all ? rows.slice(0, 40) : rows.slice(0, 10);
  const max = Math.max(...rows.map((r) => (mode === "protein" ? r.proteinPerEuro : r.kcalPerEuro)), 1);

  return (
    <section className="card mt-3 space-y-3" data-testid="value-ranking">
      <div className="flex items-center gap-2">
        <Coins size={18} className="text-carbs" />
        <p className="flex-1 font-semibold">Le plus rentable pour 1 €</p>
      </div>
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-line p-1 text-sm">
        {(["protein", "kcal"] as const).map((m) => (
          <button key={m} className={`rounded-lg py-1.5 ${mode === m ? "bg-surface-2 font-semibold" : "text-muted"}`} onClick={() => setMode(m)}>
            {m === "protein" ? "Protéines" : "Calories"}
          </button>
        ))}
      </div>
      <ol className="space-y-1.5">
        {shown.map((r, i) => {
          const v = mode === "protein" ? r.proteinPerEuro : r.kcalPerEuro;
          return (
            <li key={r.key} className="text-sm">
              <div className="flex items-baseline gap-2">
                <span className="w-5 shrink-0 text-xs text-muted">{i + 1}.</span>
                <span className="min-w-0 flex-1 truncate">
                  {r.name}
                  {r.own && <span className="ml-1.5 text-[10px] text-accent"> · ton prix</span>}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {Math.round(v)} {mode === "protein" ? "g" : "kcal"}
                </span>
              </div>
              <div className="ml-7 mt-0.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-carbs" style={{ width: `${(v / max) * 100}%` }} />
                </div>
                <span className="w-16 shrink-0 text-right text-[10px] text-muted">{euro(r.pricePerKg)}/kg</span>
              </div>
            </li>
          );
        })}
      </ol>
      {rows.length > 10 && (
        <button className="w-full text-xs text-accent" onClick={() => setAll(!all)}>
          {all ? "Voir moins" : "Voir plus"}
        </button>
      )}
      <p className="text-[11px] text-muted">{mode === "protein" ? "Vraies sources de protéines (≥ 20 % des calories). " : ""}Prix moyens en France, remplacés par ce que tu as vraiment payé quand tu scannes un produit ou termines tes courses.</p>
    </section>
  );
}
