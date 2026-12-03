"use client";

import { useMemo, useState, useTransition } from "react";
import { History, Plus, Search, Star, X } from "lucide-react";
import { FOODS, type Food } from "@/lib/foods";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { addDays, toDayString } from "@/lib/dates";
import { asFood, forgetFood, rememberFood, bumpMyFood } from "@/lib/myFoods";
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
  const [per100, setPer100] = useState(false); // valeurs saisies « pour 100 g » (comme sur l'étiquette) ou pour la quantité
  const [keep, setKeep] = useState(true);
  const [pending, start] = useTransition();

  // Mes aliments (mémorisés) + derniers aliments notés (30 jours), pour les remettre en un geste.
  const mine = useData(async () => {
    const [foods, entries] = await Promise.all([all("myFoods"), all("foodEntries")]);
    const since = addDays(toDayString(), -30);
    const count = new Map<string, { e: (typeof entries)[number]; n: number }>();
    for (const e of entries) {
      if (e.date < since || e.kcal <= 0) continue;
      const k = norm(e.name);
      const c = count.get(k);
      if (!c || e.id > c.e.id) count.set(k, { e, n: (c?.n ?? 0) + 1 });
      else c.n++;
    }
    const known = new Set(foods.map((f) => norm(f.name)));
    const recent = [...count.values()]
      .filter((c) => !known.has(norm(c.e.name)))
      .sort((a, b) => b.n - a.n || b.e.id - a.e.id)
      .slice(0, 6)
      .map((c) => c.e);
    return { foods: foods.sort((a, b) => b.uses - a.uses || b.lastUsed - a.lastUsed), recent };
  }, []);
  const myAsFoods = useMemo(() => (mine?.foods ?? []).map(asFood), [mine]);

  // Tous les mots tapés doivent apparaître (ordre et accents indifférents) ; mes aliments d'abord, puis les noms qui commencent par la recherche.
  const results = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (words.length === 0) return FOODS.slice(0, 12);
    return [...myAsFoods, ...FOODS]
      .filter((f) => {
        const n = norm(`${f.name} ${f.key.startsWith("my:") ? "" : f.key.replace(/_/g, " ")}`);
        return words.every((w) => n.includes(w));
      })
      .sort(
        (a, b) =>
          Number(b.key.startsWith("my:")) - Number(a.key.startsWith("my:")) ||
          Number(norm(b.name).startsWith(words[0])) - Number(norm(a.name).startsWith(words[0])) ||
          a.name.length - b.name.length,
      )
      .slice(0, 40);
  }, [q, myAsFoods]);

  const freeTotals = per100 ? { kcal: (custom.kcal * grams) / 100, protein: (custom.protein * grams) / 100, carbs: (custom.carbs * grams) / 100, fat: (custom.fat * grams) / 100 } : custom;
  const macros = food
    ? { kcal: (food.kcal * grams) / 100, protein: (food.protein * grams) / 100, carbs: (food.carbs * grams) / 100, fat: (food.fat * grams) / 100 }
    : freeTotals;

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
      if (food?.key.startsWith("my:")) await bumpMyFood(Number(food.key.slice(3)), grams);
      else if (!food && keep) await rememberFood(name, grams, macros);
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
          {!q.trim() && mine && (mine.foods.length > 0 || mine.recent.length > 0) && (
            <div className="space-y-2">
              {mine.foods.length > 0 && (
                <div>
                  <p className="label flex items-center gap-1">
                    <Star size={12} className="text-carbs" /> Mes aliments
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {mine.foods.slice(0, 10).map((f) => (
                      <button
                        key={f.id}
                        className="chip border-carbs/40"
                        onClick={() => {
                          setFood(asFood(f));
                          setGrams(f.portionG);
                        }}
                      >
                        {f.name} <span className="text-muted">{Math.round((f.kcal * f.portionG) / 100)} kcal</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {mine.recent.length > 0 && (
                <div>
                  <p className="label flex items-center gap-1">
                    <History size={12} /> Récemment
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {mine.recent.map((e) => (
                      <button
                        key={e.id}
                        className="chip"
                        disabled={pending}
                        title="Remettre la même quantité"
                        onClick={() =>
                          start(async () => {
                            await addFoodEntries({ date, mealType: meal, source: "manuel", items: [{ name: e.name, grams: e.grams, kcal: e.kcal, protein: e.protein, carbs: e.carbs, fat: e.fat }] });
                            await rememberFood(e.name, e.grams, e);
                            reset();
                            setOpen(false);
                          })
                        }
                      >
                        + {e.name} <span className="text-muted">{Math.round(e.kcal)} kcal</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {results.map((f) => (
              <li key={f.key}>
                <button
                  className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm active:bg-surface-2"
                  onClick={() => {
                    setFood(f);
                    setGrams(f.key.startsWith("my:") ? f.gramsPerUnit ?? 100 : f.gramsPerUnit ?? 100);
                  }}
                >
                  <span className="flex items-center gap-1.5">
                    {f.key.startsWith("my:") && <Star size={12} className="shrink-0 fill-carbs text-carbs" />}
                    {f.name}
                  </span>
                  <span className="shrink-0 pl-2 text-xs text-muted">
                    {f.gramsPerUnit ? `${Math.round((f.kcal * f.gramsPerUnit) / 100)} kcal / ${f.key.startsWith("my:") ? `portion (${f.gramsPerUnit} g)` : "pièce"}` : `${f.kcal} kcal/100 ${f.unit === "ml" ? "ml" : "g"}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {q.trim() && (
            <div className="space-y-2 rounded-xl border border-line p-3">
              <p className="text-xs text-muted">Aliment absent de la liste ? Saisie libre de « {q} » :</p>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-line p-0.5 text-xs">
                {[false, true].map((v) => (
                  <button key={String(v)} className={`rounded-md py-1 ${per100 === v ? "bg-surface-2 font-semibold" : "text-muted"}`} onClick={() => setPer100(v)}>
                    {v ? "Valeurs pour 100 g (étiquette)" : "Valeurs pour cette quantité"}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2">
                <Num label="g" value={grams} onChange={setGrams} />
                <Num label="kcal" value={custom.kcal} onChange={(v) => setCustom({ ...custom, kcal: v })} />
                <Num label="P" value={custom.protein} onChange={(v) => setCustom({ ...custom, protein: v })} />
                <Num label="G" value={custom.carbs} onChange={(v) => setCustom({ ...custom, carbs: v })} />
                <Num label="L" value={custom.fat} onChange={(v) => setCustom({ ...custom, fat: v })} />
              </div>
              {per100 && <MacroPills kcal={freeTotals.kcal} p={freeTotals.protein} c={freeTotals.carbs} f={freeTotals.fat} />}
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-[var(--color-accent)]" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
                <Star size={14} className="text-carbs" /> Garder dans mes aliments
              </label>
              <button className="btn-primary w-full" disabled={pending || macros.kcal <= 0} onClick={submit}>
                Ajouter « {q} »
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2">
            <span className="flex items-center gap-1.5 font-medium">
              {food.key.startsWith("my:") && <Star size={14} className="fill-carbs text-carbs" />}
              {food.name}
            </span>
            <span className="flex items-center gap-3">
              {food.key.startsWith("my:") && (
                <button
                  className="text-xs text-muted active:text-danger"
                  onClick={async () => {
                    if (!confirm(`Retirer « ${food.name} » de mes aliments ?`)) return;
                    await forgetFood(Number(food.key.slice(3)));
                    setFood(null);
                  }}
                >
                  oublier
                </button>
              )}
              <button className="text-xs text-muted" onClick={() => setFood(null)}>
                changer
              </button>
            </span>
          </div>
          {food.gramsPerUnit && (
            <div>
              <label className="label">{food.key.startsWith("my:") ? `Portions (1 portion = ${food.gramsPerUnit} g)` : `Nombre (1 pièce ≈ ${food.gramsPerUnit} g)`}</label>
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
