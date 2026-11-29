"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Loader2, Send, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { activeProvider } from "@/lib/aiKey";
import { askCoach, type CoachMsg } from "@/lib/coach";

const STORE = "pdm-coach";
const SUGGESTIONS = [
  "J'ai mangé du riz à midi, je mange pâtes ou riz ce soir ?",
  "Qu'est-ce que je mange avant ma séance ?",
  "J'ai mal dormi, je fais quand même ma séance ?",
  "Une collation à 30 g de protéines avec ce que j'ai dans le frigo ?",
  "Comment j'organise mes révisions et ma muscu cette semaine ?",
];

/** Mise en forme légère des réponses : listes à puces et **gras**. */
function Rich({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <b key={i}>{part.slice(2, -2)}</b> : <Fragment key={i}>{part.replace(/^#+\s*/, "")}</Fragment>,
    );
  const lines = text.split("\n").filter((l, i, a) => l.trim() || (i > 0 && a[i - 1].trim()));
  return (
    <div className="space-y-1">
      {lines.map((l, i) => {
        const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
        if (m)
          return (
            <p key={i} className="flex gap-1.5 pl-1">
              <span className="text-accent">•</span>
              <span>{bold(m[1])}</span>
            </p>
          );
        return l.trim() ? <p key={i}>{bold(l)}</p> : <div key={i} className="h-1" />;
      })}
    </div>
  );
}

export default function CoachPage() {
  const [msgs, setMsgs] = useState<CoachMsg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ai = activeProvider();
    setProvider(ai ? (ai.provider === "gemini" ? "Gemini · gratuit" : "Claude") : null);
    try {
      setMsgs(JSON.parse(localStorage.getItem(STORE) ?? "[]"));
    } catch {
      setMsgs([]);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(msgs.slice(-30)));
    } catch {
      /* stockage indisponible */
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  async function send(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const history: CoachMsg[] = [...msgs, { role: "user", text: question }];
    setMsgs(history);
    setText("");
    setError(null);
    setBusy(true);
    try {
      const res = await askCoach(history);
      setMsgs([...history, { role: "assistant", text: res.text }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Le coach ne répond pas pour le moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Coach"
        subtitle={provider ? `Pose ta question · ${provider}` : "Pose ta question"}
        action={
          msgs.length > 0 ? (
            <button className="btn-icon" aria-label="Nouvelle conversation" onClick={() => (setMsgs([]), setError(null))}>
              <Trash2 size={16} />
            </button>
          ) : undefined
        }
      />

      {!provider && (
        <p className="mb-3 rounded-xl border border-warn/40 bg-warn/10 p-3 text-xs text-warn">
          Le coach utilise l&apos;IA : active Gemini (gratuit) dans{" "}
          <Link href="/profil/#analyse-photo" className="font-semibold underline">
            Profil → Analyse photo
          </Link>
          .
        </p>
      )}

      <div className="space-y-3 pb-36">
        {msgs.length === 0 && (
          <section className="card space-y-3">
            <p className="flex items-center gap-2 text-sm">
              <Bot size={18} className="text-accent" /> Je connais ta journée : repas, calories restantes, frigo, séance, sommeil, planning et budget. Demande-moi
              ce que tu veux.
            </p>
            <div className="flex flex-col gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="chip justify-start py-2 text-left text-sm" disabled={!provider} onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </section>
        )}

        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent px-3 py-2 text-sm text-accent-ink">
              {m.text}
            </div>
          ) : (
            <div key={i} className="max-w-[95%] rounded-2xl rounded-bl-md bg-surface-2 px-3 py-2.5 text-sm leading-relaxed">
              <Rich text={m.text} />
            </div>
          ),
        )}
        {busy && (
          <div className="flex w-fit items-center gap-2 rounded-2xl rounded-bl-md bg-surface-2 px-3 py-2 text-sm text-muted">
            <Loader2 size={14} className="animate-spin" /> Le coach réfléchit…
          </div>
        )}
        {error && <p className="rounded-xl bg-danger/10 p-3 text-xs text-danger break-words [overflow-wrap:anywhere]">{error}</p>}
        <div ref={endRef} />
      </div>

      <form
        className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+60px)] z-30 mx-auto flex max-w-xl items-end gap-2 border-t border-line bg-bg/95 px-4 py-2 backdrop-blur"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <textarea
          rows={1}
          className="input max-h-28 min-h-11 resize-none py-2.5"
          placeholder={provider ? "Ta question…" : "Active Gemini pour poser une question"}
          value={text}
          disabled={!provider}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
        />
        <button className="btn-primary h-11 w-11 shrink-0 px-0" aria-label="Envoyer" disabled={busy || !text.trim() || !provider}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </form>
    </>
  );
}
