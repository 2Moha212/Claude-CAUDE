"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, ImagePlus, Loader2, Plus, RotateCcw, Sparkles, Trash2, TriangleAlert } from "lucide-react";
import { MEAL_TYPES, guessMealType } from "@/lib/nutrition";
import { addFoodEntries } from "@/lib/actions/nutrition";
import { demoAnalysis, type ScanItem } from "@/lib/demoScan";
import { activeProvider, type AiProvider } from "@/lib/aiKey";
import { MacroPills } from "./ui";

interface Item {
  id: number;
  name: string;
  grams: number;
  // valeurs pour 1 g, pour recalculer quand on ajuste le grammage
  per: { kcal: number; protein: number; carbs: number; fat: number };
  confidence?: string;
}

/** Réduit la photo (≤ 1280 px, JPEG) avant envoi : plus rapide sur mobile et moins cher côté API. */
async function compress(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

let nextId = 1;

export default function MealScanner({ date, kcalLeft }: { date: string; kcalLeft: number }) {
  const [ai, setAi] = useState<{ provider: AiProvider; key: string } | null>(null);
  useEffect(() => setAi(activeProvider()), []);
  const provider = ai?.provider ?? "demo";
  const [hint, setHint] = useState("");
  const router = useRouter();
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [notes, setNotes] = useState("");
  const [usedProvider, setUsedProvider] = useState<string>("demo");
  const [meal, setMeal] = useState<string>(guessMealType());
  const [saving, startSave] = useTransition();

  const lastFile = useRef<File | null>(null);

  async function onFile(file?: File) {
    if (!file) return;
    lastFile.current = file;
    setError(null);
    setItems(null);
    setLoading(true);
    try {
      const dataUrl = await compress(file);
      setPreview(dataUrl);
      let data: { items: ScanItem[]; notes: string };
      if (ai?.provider === "gemini") {
        // Analyse réelle : le téléphone appelle directement Gemini (offre gratuite) avec la clé enregistrée dans Profil.
        const { analyzeMealGemini } = await import("@/lib/visionGemini");
        data = await analyzeMealGemini(ai.key, dataUrl, hint);
        setUsedProvider("Gemini");
      } else if (ai?.provider === "claude") {
        const { analyzeMeal } = await import("@/lib/vision");
        data = await analyzeMeal(ai.key, dataUrl, hint);
        setUsedProvider("Claude");
      } else {
        await new Promise((r) => setTimeout(r, 700));
        data = demoAnalysis(dataUrl);
        setUsedProvider("demo");
      }
      setNotes(data.notes);
      if (data.items.length === 0) setError(data.notes || "Aucun aliment reconnu sur la photo.");
      setItems(
        data.items.map((i) => {
          const g = Math.max(1, i.grams);
          return {
            id: nextId++,
            name: i.name,
            grams: Math.round(i.grams),
            confidence: i.confidence,
            per: { kcal: i.kcal / g, protein: i.protein / g, carbs: i.carbs / g, fat: i.fat / g },
          };
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analyse impossible");
    } finally {
      setLoading(false);
    }
  }

  const totals = (items ?? []).reduce(
    (a, i) => ({ kcal: a.kcal + i.per.kcal * i.grams, protein: a.protein + i.per.protein * i.grams, carbs: a.carbs + i.per.carbs * i.grams, fat: a.fat + i.per.fat * i.grams }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );

  function update(id: number, patch: Partial<Item>) {
    setItems((list) => list?.map((i) => (i.id === id ? { ...i, ...patch } : i)) ?? null);
  }

  function save() {
    if (!items?.length) return;
    startSave(async () => {
      await addFoodEntries({
        date,
        mealType: meal,
        source: "photo",
        items: items.map((i) => ({
          name: i.name,
          grams: i.grams,
          kcal: i.per.kcal * i.grams,
          protein: i.per.protein * i.grams,
          carbs: i.per.carbs * i.grams,
          fat: i.per.fat * i.grams,
        })),
      });
      router.push(`/nutrition/?date=${date}`);
    });
  }

  return (
    <div className="space-y-3">
      {provider === "demo" ? (
        <p className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn/10 p-3 text-xs text-warn">
          <TriangleAlert size={16} className="shrink-0" />
          <span>
            Mode démo : la photo n&apos;est pas analysée, une assiette type est proposée.{" "}
            <Link href="/profil/#analyse-photo" className="font-semibold underline">
              Activer l&apos;analyse réelle
            </Link>{" "}
            (gratuit avec Gemini).
          </span>
        </p>
      ) : (
        !items && (
          <input
            className="input text-sm"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="Précision facultative (ex. « 2 œufs, riz à part », « sans huile »)"
          />
        )
      )}

      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      {!preview ? (
        <div className="grid grid-cols-2 gap-3">
          <button className="card flex flex-col items-center gap-3 py-8 active:scale-[0.98]" onClick={() => camRef.current?.click()}>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink">
              <Camera size={26} />
            </span>
            <span className="text-sm font-semibold">Prendre une photo</span>
          </button>
          <button className="card flex flex-col items-center gap-3 py-8 active:scale-[0.98]" onClick={() => fileRef.current?.click()}>
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-2">
              <ImagePlus size={26} />
            </span>
            <span className="text-sm font-semibold">Depuis la galerie</span>
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Repas" className="max-h-72 w-full object-cover" />
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-sm">
              <Loader2 className="animate-spin" size={28} />
              {provider === "demo" ? "Analyse de l'assiette…" : `${provider === "gemini" ? "Gemini" : "Claude"} analyse ton assiette… (5 à 30 s)`}
            </div>
          )}
          <button
            className="absolute right-2 top-2 btn-icon bg-black/60"
            onClick={() => {
              setPreview(null);
              setItems(null);
              setError(null);
            }}
            aria-label="Reprendre"
          >
            <RotateCcw size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="space-y-2 rounded-xl bg-danger/10 p-3 text-sm text-danger break-words [overflow-wrap:anywhere]">
          <p>{error}</p>
          {lastFile.current && !loading && (
            <button className="btn-ghost w-full py-2 text-text" onClick={() => onFile(lastFile.current ?? undefined)}>
              <RotateCcw size={14} /> Réessayer
            </button>
          )}
        </div>
      )}

      {items && (
        <>
          <div className="card space-y-1">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Sparkles size={16} className="text-accent" /> Estimation {usedProvider === "demo" ? "(démo)" : `(${usedProvider})`}
              </p>
              <span className={`text-xs ${totals.kcal > kcalLeft ? "text-warn" : "text-muted"}`}>
                {Math.max(0, kcalLeft)} kcal restantes aujourd&apos;hui
              </span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{Math.round(totals.kcal)} kcal</p>
            <MacroPills p={totals.protein} c={totals.carbs} f={totals.fat} />
            {notes && <p className="pt-1 text-xs text-muted">{notes}</p>}
          </div>

          <ul className="space-y-2">
            {items.map((i) => (
              <li key={i.id} className="card space-y-2 p-3">
                <div className="flex items-center gap-2">
                  <input className="input py-2 font-medium" value={i.name} onChange={(e) => update(i.id, { name: e.target.value })} />
                  <button className="p-2 text-muted active:text-danger" onClick={() => setItems(items.filter((x) => x.id !== i.id))} aria-label="Retirer">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn-icon" onClick={() => update(i.id, { grams: Math.max(0, i.grams - 10) })}>
                    −
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(400, i.grams * 2)}
                    step={5}
                    value={i.grams}
                    onChange={(e) => update(i.id, { grams: Number(e.target.value) })}
                    className="flex-1 accent-[var(--color-accent)]"
                  />
                  <button className="btn-icon" onClick={() => update(i.id, { grams: i.grams + 10 })}>
                    +
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input w-20 px-2 py-2 text-center"
                    value={i.grams}
                    onChange={(e) => update(i.id, { grams: Number(e.target.value) || 0 })}
                  />
                  <span className="text-xs text-muted">g</span>
                </div>
                <div className="flex items-center justify-between">
                  <MacroPills kcal={i.per.kcal * i.grams} p={i.per.protein * i.grams} c={i.per.carbs * i.grams} f={i.per.fat * i.grams} />
                  {i.confidence && <span className="text-[10px] text-muted">confiance {i.confidence}</span>}
                </div>
              </li>
            ))}
          </ul>

          <button
            className="btn-ghost w-full"
            onClick={() => setItems([...(items ?? []), { id: nextId++, name: "Autre aliment", grams: 50, per: { kcal: 2, protein: 0.1, carbs: 0.2, fat: 0.1 } }])}
          >
            <Plus size={16} /> Ajouter un aliment oublié
          </button>

          <div className="flex gap-1 overflow-x-auto">
            {Object.entries(MEAL_TYPES).map(([k, v]) => (
              <button key={k} onClick={() => setMeal(k)} className={`chip shrink-0 ${meal === k ? "border-accent text-accent" : ""}`}>
                {v}
              </button>
            ))}
          </div>
          <button className="btn-primary w-full py-3.5 text-base" disabled={saving || items.length === 0} onClick={save}>
            {saving ? "Enregistrement…" : `Valider · ${Math.round(totals.kcal)} kcal`}
          </button>
        </>
      )}
    </div>
  );
}
