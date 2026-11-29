"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Search, X } from "lucide-react";
import { FOODS, type Food } from "@/lib/foods";
import { MEAL_TYPES, guessMealType } from "@/lib/nutrition";
import { addFoodEntries } from "@/lib/actions/nutrition";
import { MacroPills } from "./ui";

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export default function ManualFoodForm({ date }: { date: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [food, setFood] = useState<Food | null>(null);
  const [grams, setGrams] = useState(100);
  const [meal, setMeal] = useState<string>(guessMealType());
  const [custom, setCustom] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const [pending, start] = useTransition();

  // Tous les mots tapés doivent apparaître (ordre et accents indifférents) ; les noms qui commencent par la recherche d'abord.
  const results = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (words.length === 0) return FOODS.slice(0, 12);
    return FOODS.filter((f) => {
      const n = norm(`${f.name} ${f.key.replace(/_/g, " ")}`);
      return words.every((w) => n.includes(w));
    })
      .sort((a, b) => Number(norm(b.name).startsWith(words[0])) - Number(norm(a.name).startsWith(words[0])) || a.name.length - b.name.length)
      .slice(0, 40);
  }, [q]);

  const macros = food
    ? { kcal: (food.kcal * grams) / 100, protein: (food.protein * grams) / 100, carbs: (food.carbs * grams) / 100, fat: (food.fat * grams) / 100 }
    : custom;

  function reset() {
    setQ("");
    setFood(null);
    setGrams(100);
    setCustom({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  }

  function submit() {
    const name = food?.name ?? q.trim();
    if (!name) return;
    start(async () => {
      await addFoodEntries({ date, mealType: meal, source: "manuel", items: [{ name, grams, ...macros }] });
      reset();
      setOpen(false);
    });
  }

  if (!open)
    return (
      <button className="btn-ghost w-full" onClick={() => setOpen(true)}>
        <Plus size={18} /> Ajout manuel
      </button>
    );

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Ajouter un aliment</h3>
        <button className="btn-icon" onClick={() => setOpen(false)} aria-label="Fermer">
          <X size={16} />
        </button>
      </div>
      <div className="flex gap-1 overflow-x-auto">
        {Object.entries(MEAL_TYPES).map(([k, v]) => (
          <button key={k} onClick={() => setMeal(k)} className={`chip shrink-0 ${meal === k ? "border-accent text-accent" : ""}`}>
            {v}
          </button>
        ))}
      </div>
      {!food ? (
        <>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-3.5 text-muted" />
            <input className="input pl-9" placeholder={`Rechercher parmi ${FOODS.length} aliments (pancake, kebab, skyr…)`} value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          </div>
          <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {results.map((f) => (
              <li key={f.key}>
                <button
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm active:bg-surface-2"
                  onClick={() => {
                    setFood(f);
                    setGrams(f.gramsPerUnit ?? 100);
                  }}
                >
                  <span>{f.name}</span>
                  <span className="shrink-0 pl-2 text-xs text-muted">
                    {f.gramsPerUnit ? `${Math.round((f.kcal * f.gramsPerUnit) / 100)} kcal / pièce` : `${f.kcal} kcal/100 ${f.unit === "ml" ? "ml" : "g"}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {q.trim() && (
            <div className="space-y-2 rounded-xl border border-line p-3">
              <p className="text-xs text-muted">Aliment absent de la liste ? Saisie libre de « {q} » :</p>
              <div className="grid grid-cols-5 gap-2">
                <Num label="g" value={grams} onChange={setGrams} />
                <Num label="kcal" value={custom.kcal} onChange={(v) => setCustom({ ...custom, kcal: v })} />
                <Num label="P" value={custom.protein} onChange={(v) => setCustom({ ...custom, protein: v })} />
                <Num label="G" value={custom.carbs} onChange={(v) => setCustom({ ...custom, carbs: v })} />
                <Num label="L" value={custom.fat} onChange={(v) => setCustom({ ...custom, fat: v })} />
              </div>
              <button className="btn-primary w-full" disabled={pending} onClick={submit}>
                Ajouter « {q} »
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2">
            <span className="font-medium">{food.name}</span>
            <button className="text-xs text-muted" onClick={() => setFood(null)}>
              changer
            </button>
          </div>
          {food.gramsPerUnit && (
            <div>
              <label className="label">Nombre (1 pièce ≈ {food.gramsPerUnit} g)</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    className={`chip flex-1 justify-center py-1.5 ${grams === n * food.gramsPerUnit! ? "border-accent text-accent" : ""}`}
                    onClick={() => setGrams(n * food.gramsPerUnit!)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="label">Quantité ({food.unit === "ml" ? "ml" : "g"})</label>
            <div className="flex items-center gap-2">
              {[-50, -10].map((d) => (
                <button key={d} className="btn-icon" onClick={() => setGrams(Math.max(0, grams + d))}>
                  {d}
                </button>
              ))}
              <input type="number" inputMode="decimal" className="input text-center" value={grams} onChange={(e) => setGrams(Number(e.target.value) || 0)} />
              {[10, 50].map((d) => (
                <button key={d} className="btn-icon" onClick={() => setGrams(grams + d)}>
                  +{d}
                </button>
              ))}
            </div>
          </div>
          <MacroPills kcal={macros.kcal} p={macros.protein} c={macros.carbs} f={macros.fat} />
          <button className="btn-primary w-full" disabled={pending} onClick={submit}>
            {pending ? "Ajout…" : "Ajouter au journal"}
          </button>
        </div>
      )}
    </div>
  );
}

function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="label text-center">{label}</span>
      <input type="number" inputMode="decimal" className="input px-1 text-center" value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
    </label>
  );
}
