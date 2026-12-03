"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, Check, Loader2, MessageCircle, Send, Trash2 } from "lucide-react";
import { activeProvider } from "@/lib/aiKey";
import { addFoodEntries } from "@/lib/actions/nutrition";
import { MEAL_TYPES, guessMealType } from "@/lib/nutrition";
import type { ChatAnalysis, ChatContext } from "@/lib/mealPrompt";
import { all } from "@/lib/idb";

async function myFoodsForPrompt() {
  const foods = (await all("myFoods").catch(() => [])).sort((a, b) => b.uses - a.uses).slice(0, 30);
  return foods.map((f) => `- ${f.name} : ${f.kcal} kcal, P ${f.protein} g, G ${f.carbs} g, L ${f.fat} g pour 100 g ; portion ${f.portionG} g`);
}
import { MacroPills } from "./ui";

interface ChatItem {
  name: string;
  grams: number;
  per: { kcal: number; protein: number; carbs: number; fat: number }; // pour 1 g
}

interface Msg {
  id: number;
  role: "user" | "assistant";
  text: string;
  photo?: boolean;
  items?: ChatItem[];
  notes?: string;
  source?: string;
  meal?: string;
  added?: boolean;
  pending?: boolean;
}

const SUGGESTIONS = ["1 scoop de whey avec 300 ml de lait", "3 pancakes avec du sirop d'érable", "Il me reste combien de protéines ?"];

async function compress(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

const toItems = (r: ChatAnalysis): ChatItem[] =>
  r.items.map((i) => {
    const g = Math.max(1, i.grams);
    return { name: i.name, grams: Math.round(i.grams), per: { kcal: i.kcal / g, protein: i.protein / g, carbs: i.carbs / g, fat: i.fat / g } };
  });

/** Chat nutrition : « j'ai pris un scoop de whey » → aliments + macros, ajoutés au journal en un appui. */
export default function NutritionChat({ date, context }: { date: string; context: ChatContext }) {
  const storeKey = `pdm-chat-${date}`;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [providerName, setProviderName] = useState("calcul local");
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    const ai = activeProvider();
    setProviderName(ai ? (ai.provider === "gemini" ? "Gemini" : "Claude") : "calcul local");
    try {
      const saved = JSON.parse(sessionStorage.getItem(storeKey) ?? "[]") as Msg[];
      setMsgs(saved.filter((m) => !m.pending));
      nextId.current = Math.max(1, ...saved.map((m) => m.id + 1));
    } catch {
      setMsgs([]);
    }
  }, [storeKey]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(msgs.filter((m) => !m.pending).slice(-30)));
    } catch {
      /* stockage indisponible */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, storeKey]);

  const patch = (id: number, p: Partial<Msg>) => setMsgs((list) => list.map((m) => (m.id === id ? { ...m, ...p } : m)));

  async function send(message: string, photoFile?: File) {
    const msg = message.trim();
    if ((!msg && !photoFile) || busy) return;
    setText("");
    setBusy(true);
    const userId = nextId.current++;
    const botId = nextId.current++;
    setMsgs((l) => [...l, { id: userId, role: "user", text: msg || "📷 Photo du repas", photo: !!photoFile }, { id: botId, role: "assistant", text: "", pending: true }]);

    const ai = activeProvider();
    let result: ChatAnalysis | null = null;
    let source = "calcul local";
    let warning = "";
    try {
      const photo = photoFile ? await compress(photoFile) : undefined;
      if (ai?.provider === "gemini") {
        const { chatMealGemini } = await import("@/lib/visionGemini");
        result = await chatMealGemini(ai.key, msg, { ...context, myFoods: await myFoodsForPrompt() }, photo);
        source = "Gemini";
      } else if (ai?.provider === "claude") {
        const { chatMealClaude } = await import("@/lib/vision");
        result = await chatMealClaude(ai.key, msg, { ...context, myFoods: await myFoodsForPrompt() }, photo);
        source = "Claude";
      } else if (photo) {
        warning = "Pour analyser une photo, active Gemini (gratuit) dans Profil → Analyse photo.";
      }
    } catch (e) {
      warning = e instanceof Error ? e.message : "IA indisponible.";
    }
    if (!result && msg) {
      // Pas d'IA (ou IA saturée) : lecture locale de la phrase avec la base d'aliments.
      const [{ parseMealText }, { myFoodsAsFoods }] = await Promise.all([import("@/lib/localParse"), import("@/lib/myFoods")]);
      result = parseMealText(msg, await myFoodsAsFoods());
      // Clé invalide : on garde le message (il faut agir) ; saturation / quota : message court.
      if (warning) warning = /Clé|Accès refusé/.test(warning) ? `⚠️ ${warning} En attendant, calcul local :` : `⚠️ ${source === "calcul local" && ai ? (ai.provider === "gemini" ? "Gemini" : "Claude") : "L'IA"} est indisponible pour le moment, calcul local :`;
    }
    patch(botId, {
      pending: false,
      text: [warning, result?.reply].filter(Boolean).join(" ") || "Je n'ai pas compris.",
      items: result && result.items.length ? toItems(result) : undefined,
      notes: result?.notes || undefined,
      source,
      meal: context.mealType,
    });
    setBusy(false);
  }

  return (
    <section className="card space-y-3 p-3">
      <div className="flex items-center justify-between px-1">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <MessageCircle size={16} className="text-accent" /> Dis-moi ce que tu as mangé
        </p>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted">{providerName}</span>
          {msgs.length > 0 && (
            <button className="p-1 text-muted" aria-label="Effacer la conversation" onClick={() => setMsgs([])}>
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {msgs.length === 0 ? (
        <div className="space-y-2 px-1">
          <p className="text-xs text-muted">
            Écris (ou dicte avec le micro du clavier) ce que tu as mangé, ou envoie une photo : je remplis les macros.
            {providerName === "calcul local" && (
              <>
                {" "}
                Pour une meilleure compréhension et les photos,{" "}
                <Link href="/profil/#analyse-photo" className="text-accent underline">
                  active Gemini (gratuit)
                </Link>
                .
              </>
            )}
          </p>
          <Link href="/coach/" className="block text-xs text-accent">
            Une vraie question (« pâtes ou riz ce soir ? ») → demande au Coach
          </Link>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip text-left" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div ref={listRef} className="max-h-[60vh] space-y-2 overflow-y-auto px-1">
          {msgs.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent px-3 py-2 text-sm text-accent-ink">
                {m.text}
              </div>
            ) : (
              <BotMessage key={m.id} m={m} date={date} onPatch={(p) => patch(m.id, p)} />
            ),
          )}
        </div>
      )}

      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <button type="button" className="btn-icon h-11 w-11 shrink-0" aria-label="Envoyer une photo" onClick={() => fileRef.current?.click()} disabled={busy}>
          <Camera size={18} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) send(text, f);
          }}
        />
        <textarea
          rows={1}
          className="input max-h-28 min-h-11 resize-none py-2.5"
          placeholder="Ex. : 1 scoop de whey + une banane"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
        />
        <button className="btn-primary h-11 w-11 shrink-0 px-0" aria-label="Envoyer" disabled={busy || !text.trim()}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </form>
    </section>
  );
}

function BotMessage({ m, date, onPatch }: { m: Msg; date: string; onPatch: (p: Partial<Msg>) => void }) {
  const [saving, setSaving] = useState(false);
  if (m.pending)
    return (
      <div className="flex w-fit items-center gap-2 rounded-2xl rounded-bl-md bg-surface-2 px-3 py-2 text-sm text-muted">
        <Loader2 size={14} className="animate-spin" /> Je calcule…
      </div>
    );
  const items = m.items ?? [];
  const totals = items.reduce(
    (a, i) => ({ kcal: a.kcal + i.per.kcal * i.grams, p: a.p + i.per.protein * i.grams, c: a.c + i.per.carbs * i.grams, f: a.f + i.per.fat * i.grams }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  );
  const setGrams = (idx: number, grams: number) => onPatch({ items: items.map((it, i) => (i === idx ? { ...it, grams } : it)) });

  return (
    <div className="max-w-[95%] space-y-2 rounded-2xl rounded-bl-md bg-surface-2 p-3 text-sm [overflow-wrap:anywhere]">
      <p>{m.text}</p>
      {items.length > 0 && (
        <>
          <ul className="divide-y divide-line rounded-xl bg-surface">
            {items.map((it, idx) => (
              <li key={idx} className="flex items-center gap-2 px-2.5 py-1.5">
                <span className="min-w-0 flex-1 truncate text-xs">{it.name}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  disabled={m.added}
                  className="w-16 rounded-lg border border-line bg-surface-2 px-1.5 py-1 text-center text-sm"
                  value={it.grams}
                  onChange={(e) => setGrams(idx, Number(e.target.value) || 0)}
                />
                <span className="w-16 text-right text-[11px] tabular-nums text-muted">{Math.round(it.per.kcal * it.grams)} kcal</span>
                {!m.added && (
                  <button className="text-muted active:text-danger" aria-label="Retirer" onClick={() => onPatch({ items: items.filter((_, i) => i !== idx) })}>
                    <Trash2 size={12} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <MacroPills kcal={totals.kcal} p={totals.p} c={totals.c} f={totals.f} />
          {m.notes && <p className="text-[11px] text-muted">{m.notes}</p>}
          {m.added ? (
            <p className="flex items-center gap-1 text-xs font-medium text-ok">
              <Check size={14} /> Ajouté au journal ({MEAL_TYPES[(m.meal ?? "collation") as keyof typeof MEAL_TYPES]})
            </p>
          ) : (
            <>
              <div className="flex gap-1 overflow-x-auto">
                {Object.entries(MEAL_TYPES).map(([k, v]) => (
                  <button key={k} onClick={() => onPatch({ meal: k })} className={`chip shrink-0 ${(m.meal ?? guessMealType()) === k ? "border-accent text-accent" : ""}`}>
                    {v}
                  </button>
                ))}
              </div>
              <button
                className="btn-primary w-full"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  await addFoodEntries({
                    date,
                    mealType: m.meal ?? guessMealType(),
                    source: m.source === "calcul local" ? "chat" : "chat IA",
                    items: items.map((i) => ({ name: i.name, grams: i.grams, kcal: i.per.kcal * i.grams, protein: i.per.protein * i.grams, carbs: i.per.carbs * i.grams, fat: i.per.fat * i.grams })),
                  });
                  onPatch({ added: true });
                  setSaving(false);
                }}
              >
                <Check size={16} /> Ajouter au journal · {Math.round(totals.kcal)} kcal
              </button>
            </>
          )}
          <p className="text-[10px] text-muted">via {m.source}</p>
        </>
      )}
    </div>
  );
}
