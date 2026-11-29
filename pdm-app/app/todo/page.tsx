"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bell, BellOff, CalendarPlus, Check, ChevronDown, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { Empty, Loading, PageHeader, Tabs } from "@/components/ui";
import { all } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { FOODS } from "@/lib/foods";
import { euro } from "@/lib/format";
import { formatDayLong, toDayString } from "@/lib/dates";
import { addManyShopping, addShopping, addTodo, deleteShopping, deleteTodo, finishShopping, toggleShopping, toggleTodo } from "@/lib/actions/todo";
import { downloadIcs, formatRemind, parseReminder, todoStart } from "@/lib/reminders";
import type { Todo } from "@/lib/types";

export default function TodoPage() {
  return (
    <Suspense fallback={<Loading />}>
      <TodoInner />
    </Suspense>
  );
}

function TodoInner() {
  const tab = useSearchParams().get("tab") === "rappels" ? "rappels" : "courses";
  return (
    <>
      <PageHeader title="To-do" subtitle="Courses à acheter et choses à ne pas oublier" />
      <Tabs
        base="/todo/"
        current={tab}
        tabs={[
          { key: "courses", label: "🛒 Courses" },
          { key: "rappels", label: "⏰ Rappels" },
        ]}
      />
      {tab === "courses" ? <Courses /> : <Rappels />}
    </>
  );
}

// ---------------- Courses ----------------

function Courses() {
  const data = useData(async () => {
    const [shopping, pantry] = await Promise.all([all("shopping"), all("pantry")]);
    const low = pantry.filter((p) => p.quantityBought > 0 && p.quantity / p.quantityBought < 0.2);
    return { shopping: shopping.sort((a, b) => a.createdAt - b.createdAt), low };
  }, []);
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [total, setTotal] = useState("");
  const [store, setStore] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return <Loading />;

  const todo = data.shopping.filter((s) => !s.done);
  const inCart = data.shopping.filter((s) => s.done);
  const lowMissing = data.low.filter((p) => !data.shopping.some((s) => s.name.toLowerCase() === p.name.toLowerCase()));

  return (
    <div className="space-y-3 pt-2">
      <form
        className="card space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await addShopping(name, qty);
          setName("");
          setQty("");
        }}
      >
        <div className="flex gap-2">
          <input className="input" list="foods-list" placeholder="Ajouter (ex. skyr, poulet…)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input w-24" placeholder="Qté" value={qty} onChange={(e) => setQty(e.target.value)} />
          <button className="btn-primary shrink-0 px-3" aria-label="Ajouter" disabled={!name.trim()}>
            <Plus size={18} />
          </button>
        </div>
        <datalist id="foods-list">
          {FOODS.map((f) => (
            <option key={f.key} value={f.name} />
          ))}
        </datalist>
        {lowMissing.length > 0 && (
          <button type="button" className="chip" onClick={() => addManyShopping(lowMissing.map((p) => p.name))}>
            <ShoppingCart size={12} /> Ajouter ce qui est bientôt fini ({lowMissing.map((p) => p.name).join(", ")})
          </button>
        )}
      </form>

      {todo.length === 0 && inCart.length === 0 && <Empty>Liste vide. Ajoute ce que tu dois acheter, ou depuis « Idées repas » les ingrédients manquants.</Empty>}

      {todo.length > 0 && (
        <ul className="card divide-y divide-line p-0">
          {todo.map((s) => (
            <li key={s.id} className="flex items-center gap-3 px-4 py-3">
              <button className="h-6 w-6 shrink-0 rounded-md border-2 border-line" aria-label="Acheté" onClick={() => toggleShopping(s.id)} />
              <span className="min-w-0 flex-1 truncate">{s.name}</span>
              {s.quantity && <span className="text-xs text-muted">{s.quantity}</span>}
              <button className="p-1 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteShopping(s.id)}>
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {inCart.length > 0 && (
        <>
          <h2 className="section-title">Dans le panier ({inCart.length})</h2>
          <ul className="card divide-y divide-line p-0">
            {inCart.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-muted">
                <button className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent text-accent-ink" aria-label="Remettre" onClick={() => toggleShopping(s.id)}>
                  <Check size={14} />
                </button>
                <span className="min-w-0 flex-1 truncate line-through">{s.name}</span>
                {s.quantity && <span className="text-xs">{s.quantity}</span>}
              </li>
            ))}
          </ul>
          <form
            className="card space-y-2 border-accent/50"
            onSubmit={async (e) => {
              e.preventDefault();
              const t = parseFloat(total.replace(",", ".")) || 0;
              const n = await finishShopping(t, store);
              setMsg(`${n} article${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""} au frigo${t > 0 ? `, ticket de ${euro(t)} ajouté au budget` : ""}.`);
              setTotal("");
              setStore("");
            }}
          >
            <p className="text-sm font-semibold">Terminer les courses</p>
            <p className="text-xs text-muted">Combien ça t&apos;a coûté ? Les articles cochés vont dans ton frigo et le ticket dans ton budget.</p>
            <div className="grid grid-cols-2 gap-2">
              <input className="input text-lg font-semibold" type="number" step="0.01" inputMode="decimal" placeholder="Total €" value={total} onChange={(e) => setTotal(e.target.value)} />
              <input className="input" placeholder="Magasin" value={store} onChange={(e) => setStore(e.target.value)} />
            </div>
            <button className="btn-primary w-full">
              <Check size={16} /> Ranger dans le frigo
            </button>
          </form>
        </>
      )}
      {msg && <p className="rounded-xl bg-ok/10 p-3 text-xs text-ok">{msg}</p>}
    </div>
  );
}

// ---------------- Rappels ----------------

function NotifCard() {
  const [perm, setPerm] = useState<string>(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));
  const ios = typeof navigator !== "undefined" && /iphone|ipad/i.test(navigator.userAgent);
  const standalone = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone);
  if (perm === "granted")
    return (
      <p className="flex items-center gap-2 rounded-xl bg-ok/10 p-2.5 text-xs text-ok">
        <Bell size={14} /> Notifications activées (quand l&apos;app est ouverte ou récemment utilisée). Pour une alerte garantie, ajoute le rappel à ton calendrier 📅.
      </p>
    );
  return (
    <div className="card space-y-2 p-3 text-xs">
      <p className="flex items-center gap-2 font-semibold">
        <BellOff size={14} className="text-warn" /> Notifications
      </p>
      {perm === "unsupported" || (ios && !standalone) ? (
        <p className="text-muted">Sur iPhone, les notifications ne marchent que dans l&apos;app installée (Partager → « Sur l&apos;écran d&apos;accueil »). En attendant, utilise le bouton 📅 pour mettre le rappel dans ton calendrier.</p>
      ) : (
        <>
          <p className="text-muted">Autorise les notifications pour être prévenu à l&apos;heure du rappel.</p>
          <button className="btn-ghost w-full py-2" onClick={async () => setPerm(await Notification.requestPermission())}>
            <Bell size={14} /> Activer les notifications
          </button>
        </>
      )}
    </div>
  );
}

const REMIND_OPTIONS = [
  [0, "Pas de rappel"],
  [10, "10 min avant"],
  [30, "30 min avant"],
  [60, "1 h avant"],
  [120, "2 h avant"],
  [1440, "La veille"],
] as const;

function Rappels() {
  const todos = useData(async () => all("todos"), []);
  const [text, setText] = useState("");
  const [edit, setEdit] = useState<{ title: string; date: string; time: string; remindMin: number } | null>(null);
  const [showDone, setShowDone] = useState(false);
  const parsed = useMemo(() => (text.trim() ? parseReminder(text) : null), [text]);
  const form = edit ?? (parsed ? { title: parsed.title, date: parsed.date ?? "", time: parsed.time ?? "", remindMin: parsed.remindMin ?? 0 } : null);
  if (!todos) return <Loading />;

  const now = Date.now();
  const upcoming = todos.filter((t) => !t.done && t.date).sort((a, b) => `${a.date}${a.time ?? ""}`.localeCompare(`${b.date}${b.time ?? ""}`));
  const undated = todos.filter((t) => !t.done && !t.date);
  const done = todos.filter((t) => t.done);

  return (
    <div className="space-y-3 pt-2">
      <NotifCard />
      <form
        className="card space-y-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!form) return;
          await addTodo({ title: form.title, date: form.date || null, time: form.time || null, remindMin: form.remindMin || null });
          setText("");
          setEdit(null);
        }}
      >
        <textarea
          rows={2}
          className="input resize-none"
          placeholder="Ex. : lundi rdv à 10h20 préfecture, prévenir 1h avant"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setEdit(null);
          }}
        />
        {form && (
          <div className="space-y-2 rounded-xl bg-surface-2 p-2.5">
            <input className="input py-2 font-medium" value={form.title} onChange={(e) => setEdit({ ...form, title: e.target.value })} />
            <div className="grid grid-cols-3 gap-2">
              <input type="date" className="input px-1.5 py-2 text-sm" value={form.date} onChange={(e) => setEdit({ ...form, date: e.target.value })} />
              <input type="time" className="input px-1.5 py-2 text-sm" value={form.time} onChange={(e) => setEdit({ ...form, time: e.target.value })} />
              <select className="input px-1.5 py-2 text-sm" value={form.remindMin} onChange={(e) => setEdit({ ...form, remindMin: Number(e.target.value) })}>
                {REMIND_OPTIONS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn-primary w-full">
              <Plus size={16} /> Ajouter{form.date && form.time ? " (et au planning)" : ""}
            </button>
          </div>
        )}
      </form>

      {upcoming.length === 0 && undated.length === 0 && <Empty>Rien à faire pour l&apos;instant.</Empty>}
      {upcoming.length > 0 && (
        <>
          <h2 className="section-title">À venir</h2>
          <ul className="space-y-2">{upcoming.map((t) => <TodoRow key={t.id} t={t} past={(todoStart(t)?.getTime() ?? Infinity) < now} />)}</ul>
        </>
      )}
      {undated.length > 0 && (
        <>
          <h2 className="section-title">Sans date</h2>
          <ul className="space-y-2">{undated.map((t) => <TodoRow key={t.id} t={t} />)}</ul>
        </>
      )}
      {done.length > 0 && (
        <>
          <button className="section-title flex items-center gap-1" onClick={() => setShowDone(!showDone)}>
            Fait ({done.length}) <ChevronDown size={14} className={showDone ? "rotate-180" : ""} />
          </button>
          {showDone && <ul className="space-y-2">{done.map((t) => <TodoRow key={t.id} t={t} />)}</ul>}
        </>
      )}
    </div>
  );
}

function TodoRow({ t, past }: { t: Todo; past?: boolean }) {
  const today = toDayString();
  return (
    <li className={`card flex items-start gap-3 p-3 ${t.done ? "opacity-50" : ""}`}>
      <button
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${t.done ? "border-accent bg-accent text-accent-ink" : "border-line"}`}
        aria-label={t.done ? "Pas fait" : "Fait"}
        onClick={() => toggleTodo(t.id)}
      >
        {t.done && <Check size={14} />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`font-medium ${t.done ? "line-through" : ""}`}>{t.title}</p>
        {t.date && (
          <p className={`text-xs ${past && !t.done ? "text-danger" : "text-muted"}`}>
            {t.date === today ? "Aujourd'hui" : formatDayLong(t.date)}
            {t.time ? ` · ${t.time}` : ""}
            {t.time && t.remindMin ? ` · 🔔 ${formatRemind(t.remindMin)}` : ""}
          </p>
        )}
        {t.date && t.time && !t.done && (
          <button className="mt-1 flex items-center gap-1 text-xs font-medium text-accent" onClick={() => downloadIcs(t)}>
            <CalendarPlus size={12} /> Ajouter à mon calendrier (alerte garantie)
          </button>
        )}
      </div>
      <button className="p-1 text-muted active:text-danger" aria-label="Supprimer" onClick={() => deleteTodo(t.id)}>
        <Trash2 size={14} />
      </button>
    </li>
  );
}
