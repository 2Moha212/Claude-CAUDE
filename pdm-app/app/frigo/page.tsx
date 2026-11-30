"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Minus, PiggyBank, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Empty, Loading, MacroPills, PageHeader, Tabs } from "@/components/ui";
import CookButton from "@/components/CookButton";
import ProductScanner from "@/components/ProductScanner";
import AiRecipes from "@/components/AiRecipes";
import BatchCooking from "@/components/BatchCooking";
import ValueRanking from "@/components/ValueRanking";
import { addManyShopping, addShopping } from "@/lib/actions/todo";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { getBudget, getDaySummary } from "@/lib/data";
import { CATEGORIES, FOODS } from "@/lib/foods";
import { generateIdeas, gramsInStock, pricePerGram } from "@/lib/mealgen";
import { MEAL_TYPES } from "@/lib/nutrition";
import { euro, int } from "@/lib/format";
import { formatDayShort, toDayString } from "@/lib/dates";
import { addExpense, addPantryItem, adjustPantry, deleteExpense, deletePantryItem, restockPantry, updateBudget } from "@/lib/actions/pantry";

type SP = { tab?: string; maxCost?: string; meal?: string; missing?: string };

export default function FrigoPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Frigo />
    </Suspense>
  );
}

function Frigo() {
  const params = useSearchParams();
  const sp: SP = { tab: params.get("tab") ?? undefined, maxCost: params.get("maxCost") ?? undefined, meal: params.get("meal") ?? undefined, missing: params.get("missing") ?? undefined };
  const tab = sp.tab === "idees" || sp.tab === "budget" ? sp.tab : "stock";
  return (
    <>
      <PageHeader title="Frigo & budget" subtitle="Stock, idées repas et dépenses de courses" />
      <Tabs
        base="/frigo/"
        current={tab}
        tabs={[
          { key: "stock", label: "Stock" },
          { key: "idees", label: "Idées repas" },
          { key: "budget", label: "Budget" },
        ]}
      />
      {tab === "stock" && <Stock />}
      {tab === "idees" && <Ideas sp={sp} />}
      {tab === "budget" && <Budget />}
    </>
  );
}

const UNIT_LABEL: Record<string, string> = { g: "g", ml: "ml", piece: "pc" };

function Stock() {
  const items = useData(async () => (await all("pantry")).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name, "fr")), []);
  if (!items) return <Loading />;
  const value = items.reduce((a, p) => a + gramsInStock(p) * pricePerGram(p), 0);
  const groups = Object.entries(CATEGORIES)
    .map(([k, label]) => ({ k, label, items: items.filter((i) => (i.category || "autre") === k) }))
    .filter((g) => g.items.length);

  return (
    <div className="space-y-3 pt-2">
      <ProductScanner />
      <form action={addPantryItem} className="card space-y-2">
        <p className="text-sm font-semibold">Ajout rapide au stock</p>
        <input name="name" list="foods" required placeholder="Aliment (ex : Blanc de poulet)" className="input" />
        <datalist id="foods">
          {FOODS.map((f) => (
            <option key={f.key} value={f.name} />
          ))}
        </datalist>
        <div className="grid grid-cols-3 gap-2">
          <input name="quantity" type="number" step="any" inputMode="decimal" required placeholder="Quantité" className="input" />
          <select name="unit" className="input" defaultValue="auto">
            <option value="auto">Unité auto</option>
            <option value="g">g</option>
            <option value="ml">ml</option>
            <option value="piece">pièces</option>
          </select>
          <input name="price" type="number" step="0.01" inputMode="decimal" placeholder="Prix €" className="input" />
        </div>
        <button className="btn-primary w-full">
          <Plus size={16} /> Ajouter
        </button>
        <p className="text-[11px] text-muted">Les macros sont reprises automatiquement si l&apos;aliment est reconnu (liste de suggestions).</p>
      </form>

      <p className="text-xs text-muted">
        {items.length} produits · valeur du stock ≈ <b className="text-text">{euro(value)}</b>
      </p>

      {groups.length === 0 && <Empty>Ton stock est vide. Ajoute ce que tu as dans le frigo et les placards.</Empty>}
      {groups.map((g) => (
        <section key={g.k} className="card p-0">
          <h3 className="border-b border-line px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{g.label}</h3>
          <ul className="divide-y divide-line">
            {g.items.map((p) => {
              const low = p.quantityBought > 0 && p.quantity / p.quantityBought < 0.2;
              const step = p.unit === "piece" ? 1 : p.quantityBought >= 1000 ? 100 : 50;
              const kgPrice = pricePerGram(p) * 1000;
              return (
                <li key={p.id} className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted">
                        <span className={`tabular-nums ${p.quantity === 0 ? "text-danger" : low ? "text-warn" : "text-text"}`}>
                          {int(p.quantity)} {UNIT_LABEL[p.unit] ?? p.unit}
                        </span>
                        {kgPrice > 0 && ` · ${euro(kgPrice)}/${p.unit === "ml" ? "L" : "kg"}`}
                        {p.quantity === 0 ? " · épuisé" : low ? " · bientôt fini" : ""}
                      </p>
                    </div>
                    {(low || p.quantity === 0) && (
                      <button className="btn-icon text-accent" aria-label="Ajouter à la liste de courses" onClick={() => addShopping(p.name)}>
                        <ShoppingCart size={15} />
                      </button>
                    )}
                    <button className="btn-icon" aria-label="Retirer" onClick={() => adjustPantry(p.id, -step)}>
                      <Minus size={16} />
                    </button>
                    <button className="btn-icon" aria-label="Ajouter" onClick={() => adjustPantry(p.id, step)}>
                      <Plus size={16} />
                    </button>
                  </div>
                  <details className="mt-1">
                    <summary className="cursor-pointer text-[11px] text-muted">Racheter / supprimer</summary>
                    <form action={restockPantry} className="mt-2 flex gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <input name="quantity" type="number" step="any" placeholder={`Qté (${UNIT_LABEL[p.unit]})`} className="input py-2" />
                      <input name="price" type="number" step="0.01" placeholder="Prix €" className="input py-2" />
                      <button className="btn-ghost shrink-0 py-2">OK</button>
                    </form>
                    <button className="mt-2 flex items-center gap-1 text-xs text-danger" onClick={() => deletePantryItem(p.id)}>
                      <Trash2 size={12} /> Supprimer du stock
                    </button>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Ideas({ sp }: { sp: SP }) {
  const router = useRouter();
  const data = useData(async () => {
    const [pantry, { left, targets }] = await Promise.all([all("pantry"), getDaySummary(toDayString())]);
    return { pantry, left, targets };
  }, []);
  if (!data) return <Loading />;
  const { pantry, left, targets } = data;
  const maxCost = sp.maxCost ? Number(sp.maxCost) : undefined;
  const allowMissing = sp.missing === "1" ? 1 : 0;
  const meal = sp.meal && sp.meal in MEAL_TYPES ? sp.meal : undefined;
  const ideas = generateIdeas(pantry, left, { maxCost, meal, allowMissing }).slice(0, 12);

  return (
    <div className="space-y-3 pt-2">
      <div className="card">
        <p className="text-xs text-muted">Il te reste aujourd&apos;hui</p>
        <MacroPills kcal={Math.max(0, left.kcal)} p={Math.max(0, left.protein)} c={Math.max(0, left.carbs)} f={Math.max(0, left.fat)} />
        <form
          className="mt-3 grid grid-cols-2 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const q = new URLSearchParams();
            q.set("tab", "idees");
            for (const [k, v] of new FormData(e.currentTarget)) if (v) q.set(k, String(v));
            router.replace(`/frigo/?${q.toString()}`);
          }}
        >
          <label>
            <span className="label">Repas</span>
            <select name="meal" key={`m${meal}`} defaultValue={meal ?? ""} className="input py-2">
              <option value="">Tous</option>
              {Object.entries(MEAL_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Coût max / portion</span>
            <select name="maxCost" defaultValue={sp.maxCost ?? ""} className="input py-2">
              <option value="">Peu importe</option>
              {[1.5, 2, 3, 4, 5].map((c) => (
                <option key={c} value={c}>
                  ≤ {euro(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2 flex items-center gap-2 text-sm">
            <input type="checkbox" name="missing" value="1" defaultChecked={allowMissing === 1} className="h-4 w-4 accent-[var(--color-accent)]" />
            Inclure les repas où il manque 1 ingrédient
          </label>
          <button className="btn-ghost col-span-2">Filtrer</button>
        </form>
      </div>

      <BatchCooking pantry={pantry} kcalTarget={targets.kcal} />
      <AiRecipes pantry={pantry} left={left} />
      {ideas.length === 0 && <Empty>Aucun repas faisable avec ces filtres. Élargis le coût ou inclus les repas avec 1 ingrédient manquant.</Empty>}
      {ideas.map((idea) => (
        <article key={idea.recipe.id} className="card space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold leading-tight">{idea.recipe.name}</h3>
              <p className="text-xs text-muted">
                {idea.recipe.minutes} min · portion ×{idea.scale}
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold tabular-nums text-accent">{euro(idea.cost)}</p>
              <p className="text-[10px] text-muted">/ portion{idea.estimatedCost ? " (estim.)" : ""}</p>
            </div>
          </div>
          <MacroPills kcal={idea.totals.kcal} p={idea.totals.protein} c={idea.totals.carbs} f={idea.totals.fat} />
          {!idea.fitsMacros && (
            <p className="flex items-center gap-1 text-xs text-warn">
              <AlertTriangle size={12} /> Dépasse un peu ce qu&apos;il te reste aujourd&apos;hui
            </p>
          )}
          <ul className="flex flex-wrap gap-1.5">
            {idea.ingredients.map((i) => (
              <li key={i.key} className={`chip ${i.inStock ? "" : "border-danger/50 text-danger"}`}>
                {i.name} {i.grams} g{i.inStock ? "" : " · manque"}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{idea.recipe.steps}</p>
          {idea.missing.length > 0 && (
            <button className="btn-ghost w-full py-2 text-xs" onClick={() => addManyShopping(idea.missing)}>
              <ShoppingCart size={14} /> Ajouter {idea.missing.join(", ")} à la liste de courses
            </button>
          )}
          {idea.missing.length === 0 && (
            <CookButton recipeId={idea.recipe.id} meal={meal} ingredients={idea.ingredients.map((i) => ({ key: i.key, grams: i.grams, pantryId: i.pantryId }))} />
          )}
        </article>
      ))}
    </div>
  );
}

function Budget() {
  const data = useData(async () => ({ today: toDayString(), pantry: await all("pantry"), ...(await getBudget(toDayString())) }), []);
  if (!data) return <Loading />;
  const { today, profile, expenses, status: b, pantry } = data;
  const inPeriod = expenses.filter((e) => e.date >= b.start && e.date <= b.end);
  const older = expenses.filter((e) => e.date < b.start).slice(0, 10);
  const pct = Math.min(100, (b.spent / Math.max(1, b.budget)) * 100);
  const pacePct = Math.min(100, (b.expectedSpent / Math.max(1, b.budget)) * 100);

  return (
    <div className="space-y-3 pt-2">
      <section className="card">
        <div className="flex items-start justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <PiggyBank size={14} /> {profile.budgetPeriod === "week" ? "Cette semaine" : "Ce mois"} · {formatDayShort(b.start)} → {formatDayShort(b.end)}
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{euro(b.spent)}</p>
            <p className="text-xs text-muted">dépensés sur {euro(b.budget)}</p>
          </div>
          <div className="text-right">
            <p className={`text-lg font-bold tabular-nums ${b.remaining < 0 ? "text-danger" : "text-ok"}`}>{euro(b.remaining)}</p>
            <p className="text-[10px] text-muted">restant</p>
          </div>
        </div>
        <div className="relative mt-3 h-3 rounded-full bg-surface-2">
          <div className={`h-full rounded-full ${b.overBudget ? "bg-danger" : b.overPace ? "bg-warn" : "bg-accent"}`} style={{ width: `${pct}%` }} />
          <div className="absolute -top-1 h-5 w-0.5 bg-text" style={{ left: `${pacePct}%` }} title="Rythme prévu à date" />
        </div>
        <p className="mt-1 text-[10px] text-muted">Le trait blanc = ce que tu devrais avoir dépensé aujourd&apos;hui ({euro(b.expectedSpent)}).</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <Mini label="Moyenne / jour" value={euro(b.avgPerDay)} />
          <Mini label="Prévu / jour" value={euro(b.allowedPerDay)} />
          <Mini label="Projection fin" value={euro(b.projected)} warn={b.projected > b.budget} />
        </div>
        {(b.overPace || b.overBudget) && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-warn/10 p-2.5 text-xs text-warn">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            {b.overBudget
              ? `Budget dépassé de ${euro(-b.remaining)}. Cuisine le stock (onglet Idées repas) avant de racheter.`
              : `Tu dépenses plus vite que prévu (+${euro(b.spent - b.expectedSpent)} vs le rythme). À ce rythme : ${euro(b.projected)} en fin de période.`}
          </p>
        )}
      </section>

      <form id="depense" action={addExpense} className="card space-y-2 scroll-mt-20">
        <p className="text-sm font-semibold">Ajouter un ticket de courses</p>
        <div className="grid grid-cols-2 gap-2">
          <input name="amount" type="number" step="0.01" inputMode="decimal" required placeholder="Montant €" className="input text-lg font-semibold" />
          <input name="store" placeholder="Magasin" className="input" list="stores" />
          <datalist id="stores">
            {[...new Set(expenses.map((e) => e.store))].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <input name="date" type="date" defaultValue={today} className="input" />
          <input name="note" placeholder="Note (facultatif)" className="input" />
        </div>
        <button className="btn-primary w-full">
          <Plus size={16} /> Ajouter la dépense
        </button>
      </form>

      <section className="card p-0">
        <h3 className="border-b border-line px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted">Dépenses de la période</h3>
        {inPeriod.length === 0 ? (
          <p className="p-4 text-sm text-muted">Aucune dépense pour l&apos;instant.</p>
        ) : (
          <ExpenseList items={inPeriod} />
        )}
        {older.length > 0 && (
          <>
            <h3 className="border-y border-line px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted">Avant</h3>
            <ExpenseList items={older} />
          </>
        )}
      </section>

      <form action={updateBudget} key={`${profile.budgetAmount}-${profile.budgetPeriod}`} className="card space-y-2">
        <p className="text-sm font-semibold">Réglage du budget nourriture</p>
        <div className="grid grid-cols-2 gap-2">
          <input name="budgetAmount" type="number" step="1" defaultValue={profile.budgetAmount} className="input" />
          <select name="budgetPeriod" defaultValue={profile.budgetPeriod} className="input">
            <option value="week">par semaine</option>
            <option value="month">par mois</option>
          </select>
        </div>
        <button className="btn-ghost w-full">Enregistrer</button>
      </form>
      <ValueRanking pantry={pantry} />
    </div>
  );
}

function ExpenseList({ items }: { items: { id: number; date: string; amount: number; store: string; note: string | null }[] }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((e) => (
        <li key={e.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{e.store}</p>
            <p className="truncate text-xs text-muted">
              {formatDayShort(e.date)}
              {e.note ? ` · ${e.note}` : ""}
            </p>
          </div>
          <span className="font-semibold tabular-nums">{euro(e.amount)}</span>
          <button className="p-1 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteExpense(e.id)}>
            <Trash2 size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Mini({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-surface-2 p-2">
      <p className={`font-bold tabular-nums ${warn ? "text-warn" : ""}`}>{value}</p>
      <p className="text-[10px] text-muted">{label}</p>
    </div>
  );
}
