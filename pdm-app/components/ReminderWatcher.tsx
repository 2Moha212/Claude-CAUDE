"use client";

import { useEffect, useState } from "react";
import { BellRing, X } from "lucide-react";
import { all } from "@/lib/idb";
import { markNotified } from "@/lib/actions/todo";
import { formatRemind, todoStart } from "@/lib/reminders";
import { BASE } from "@/lib/basePath";

/**
 * Surveille les rappels pendant que l'app est ouverte (ou en arrière-plan récent) :
 * notification système si autorisée + bandeau dans l'app. Pour une alerte garantie app fermée,
 * l'utilisateur ajoute le rappel à son calendrier (fichier .ics avec alarme).
 */
export default function ReminderWatcher() {
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    let stop = false;
    async function check() {
      if (stop) return;
      const now = Date.now();
      const todos = await all("todos").catch(() => []);
      for (const t of todos) {
        const start = todoStart(t);
        if (!start || t.done || !t.remindMin || t.notifiedAt) continue;
        const due = start.getTime() - t.remindMin * 60_000;
        if (now < due || now > start.getTime() + 30 * 60_000) continue;
        const body = `${start.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" })} à ${t.time}${t.notes ? ` · ${t.notes}` : ""}`;
        await markNotified(t.id);
        setToast({ title: `⏰ ${t.title}`, body: `${body} (rappel ${formatRemind(t.remindMin)})` });
        try {
          if ("Notification" in window && Notification.permission === "granted") {
            const reg = await navigator.serviceWorker?.getRegistration?.(`${BASE}/`);
            if (reg) await reg.showNotification(`⏰ ${t.title}`, { body, tag: `todo-${t.id}`, icon: `${BASE}/icons/icon-192.png` });
            else new Notification(`⏰ ${t.title}`, { body });
          }
        } catch {
          /* notification refusée par le système : le bandeau suffit */
        }
      }
    }
    check();
    const id = setInterval(check, 30_000);
    const onVis = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  if (!toast) return null;
  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-[#f472b6]/50 bg-surface p-3 shadow-2xl">
      <BellRing size={20} className="mt-0.5 shrink-0 text-[#f472b6]" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{toast.title}</p>
        <p className="text-xs text-muted">{toast.body}</p>
      </div>
      <button className="p-1 text-muted" onClick={() => setToast(null)} aria-label="Fermer">
        <X size={16} />
      </button>
    </div>
  );
}
