"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Camera, Check, ChefHat, Loader2, ScanLine, X } from "lucide-react";
import { aiJSON, hasAi } from "@/lib/ai";
import { CATEGORIES, FOODS, matchFood } from "@/lib/foods";
import { RECIPES } from "@/lib/recipes";
import { ProductSchema, productPrompt, type ProductInfo } from "@/lib/mealPrompt";
import { addScannedProduct } from "@/lib/actions/pantry";
import { euro } from "@/lib/format";

async function compress(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)); // étiquette : un peu plus de détails
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** Sans IA : on retrouve le produit dans la base d'aliments à partir du texte tapé. */
function localProduct(text: string): ProductInfo | null {
  const f = matchFood(text);
  if (!f) return null;
  const qtyMatch = text.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(kg|g|l|cl|ml)?/);
  let quantity = f.unit === "piece" ? 6 : 500;
  if (qtyMatch) {
    const v = parseFloat(qtyMatch[1].replace(",", "."));
    const u = qtyMatch[2];
    quantity = u === "kg" || u === "l" ? v * 1000 : u === "cl" ? v * 10 : v;
  }
  const ideas = RECIPES.filter((r) => r.ingredients.some((i) => i.key === f.key)).slice(0, 3).map((r) => r.name);
  return {
    name: text.trim(),
    generic: f.name,
    category: f.category,
    quantity,
    unit: f.unit,
    gramsPerUnit: f.gramsPerUnit ?? 0,
    kcal100: f.kcal,
    protein100: f.protein,
    carbs100: f.carbs,
    fat100: f.fat,
    priceEstimate: Math.round(((f.pricePerKg * (f.unit === "piece" ? quantity * (f.gramsPerUnit ?? 100) : quantity)) / 1000) * 100) / 100,
    ideas,
  };
}

/** Frigo : photo de l'étiquette ou nom/marque → produit identifié → prix payé → frigo + budget + idées de repas. */
export default function ProductScanner() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prod, setProd] = useState<ProductInfo | null>(null);
  const [via, setVia] = useState("");
  const [price, setPrice] = useState("");
  const [store, setStore] = useState("");
  const [toBudget, setToBudget] = useState(true);
  const [saved, setSaved] = useState<{ name: string; ideas: string[]; budget: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function identify(photo?: File) {
    setError(null);
    setSaved(null);
    setBusy(true);
    try {
      const dataUrl = photo ? await compress(photo) : undefined;
      const res = await aiJSON(productPrompt(text), ProductSchema, dataUrl).catch((e) => {
        if (!text.trim()) throw e;
        setError(`${e instanceof Error ? e.message : "IA indisponible"} Recherche dans la base d'aliments à la place.`);
        return null;
      });
      if (res) {
        setProd(res.data);
        setVia(res.provider);
      } else if (photo && !text.trim()) {
        setError("Pour lire une étiquette en photo, active Gemini (gratuit) dans Profil → Analyse photo. Sinon, tape le nom du produit.");
      } else {
        const local = localProduct(text);
        if (!local) setError("Produit non reconnu. Précise le nom (ex. « skyr 450 g », « blanc de poulet 1 kg »).");
        setProd(local);
        setVia("base d'aliments");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Identification impossible.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setProd(null);
    setText("");
    setPrice("");
    setError(null);
  }

  if (!open)
    return (
      <button className="btn-primary w-full py-3" onClick={() => setOpen(true)}>
        <ScanLine size={18} /> Scanner un produit (étiquette ou marque)
      </button>
    );

  return (
    <section className="card space-y-3 border-accent/50">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <ScanLine size={16} className="text-accent" /> Ajouter un produit acheté
        </p>
        <button className="btn-icon" onClick={() => (setOpen(false), reset(), setSaved(null))} aria-label="Fermer">
          <X size={16} />
        </button>
      </div>

      {saved && (
        <div className="space-y-2 rounded-xl bg-ok/10 p-3 text-xs text-ok">
          <p className="font-semibold">✓ {saved.name} ajouté au frigo{saved.budget ? " et la dépense au budget" : ""}.</p>
          {saved.ideas.length > 0 && (
            <div className="text-text">
              <p className="flex items-center gap-1 font-medium">
                <ChefHat size={14} /> Idées avec ce produit :
              </p>
              <ul className="list-disc pl-5 text-muted">
                {saved.ideas.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/frigo/?tab=idees" className="inline-block font-semibold underline">
            Voir ce que je peux cuisiner maintenant →
          </Link>
        </div>
      )}

      {!prod && (
        <>
          <div className="flex gap-2">
            <button className="btn-ghost h-11 shrink-0 px-3" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Camera size={18} /> Photo
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) identify(f);
              }}
            />
            <input className="input" list="foods-scan" placeholder="ou tape : « Skyr Siggi's 450 g »" value={text} onChange={(e) => setText(e.target.value)} />
            <datalist id="foods-scan">
              {FOODS.map((f) => (
                <option key={f.key} value={f.name} />
              ))}
            </datalist>
          </div>
          <button className="btn-primary w-full" disabled={busy || !text.trim()} onClick={() => identify()}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {busy ? "Identification…" : "Identifier"}
          </button>
          {!hasAi() && (
            <p className="text-[11px] text-muted">
              Photo d&apos;étiquette : nécessite Gemini (gratuit),{" "}
              <Link href="/profil/#analyse-photo" className="text-accent underline">
                à activer dans Profil
              </Link>
              . Le nom tapé fonctionne sans.
            </p>
          )}
        </>
      )}

      {error && <p className="text-xs text-warn">{error}</p>}

      {prod && (
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault();
            await addScannedProduct({
              name: prod.name,
              generic: prod.generic,
              category: prod.category,
              quantity: prod.quantity,
              unit: prod.unit,
              gramsPerUnit: prod.gramsPerUnit || null,
              kcal100: prod.kcal100,
              protein100: prod.protein100,
              carbs100: prod.carbs100,
              fat100: prod.fat100,
              price: parseFloat(price.replace(",", ".")) || 0,
              store,
              addExpense: toBudget,
            });
            setSaved({ name: prod.name, ideas: prod.ideas, budget: toBudget && (parseFloat(price.replace(",", ".")) || 0) > 0 });
            reset();
          }}
        >
          <p className="text-[11px] text-muted">Identifié via {via} — vérifie et corrige si besoin.</p>
          <input className="input font-semibold" value={prod.name} onChange={(e) => setProd({ ...prod, name: e.target.value })} />
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-1">
              <span className="label">Quantité</span>
              <input className="input px-2" type="number" step="any" value={prod.quantity} onChange={(e) => setProd({ ...prod, quantity: Number(e.target.value) || 0 })} />
            </label>
            <label>
              <span className="label">Unité</span>
              <select className="input px-2" value={prod.unit} onChange={(e) => setProd({ ...prod, unit: e.target.value as ProductInfo["unit"] })}>
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="piece">pièces</option>
              </select>
            </label>
            <label>
              <span className="label">Rayon</span>
              <select className="input px-2" value={prod.category} onChange={(e) => setProd({ ...prod, category: e.target.value as ProductInfo["category"] })}>
                {Object.entries(CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-center">
            {(
              [
                ["kcal100", "kcal"],
                ["protein100", "P"],
                ["carbs100", "G"],
                ["fat100", "L"],
              ] as const
            ).map(([k, l]) => (
              <label key={k}>
                <span className="label">{l} /100</span>
                <input className="input px-1 text-center" type="number" step="any" value={prod[k]} onChange={(e) => setProd({ ...prod, [k]: Number(e.target.value) || 0 })} />
              </label>
            ))}
          </div>
          <div className="rounded-xl bg-surface-2 p-2.5">
            <p className="mb-1.5 text-sm font-semibold">Combien tu l&apos;as payé ?</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                className="input text-lg font-semibold"
                type="number"
                step="0.01"
                inputMode="decimal"
                placeholder={prod.priceEstimate ? `≈ ${euro(prod.priceEstimate)}` : "Prix €"}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
              <input className="input" placeholder="Magasin" value={store} onChange={(e) => setStore(e.target.value)} />
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs">
              <input type="checkbox" checked={toBudget} onChange={(e) => setToBudget(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
              Ajouter cette dépense à mon budget courses
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost" onClick={reset}>
              Annuler
            </button>
            <button className="btn-primary">
              <Check size={16} /> Ajouter au frigo
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
