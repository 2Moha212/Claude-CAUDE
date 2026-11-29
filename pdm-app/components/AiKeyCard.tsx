"use client";

import { useEffect, useState } from "react";
import { Camera, Check, KeyRound, Loader2, Trash2 } from "lucide-react";
import { clearAiKey, getAiKey, maskKey, setAiKey } from "@/lib/aiKey";

/** Réglage de la clé Claude pour l'analyse photo des repas (stockée uniquement sur cet appareil). */
export default function AiKeyCard() {
  const [saved, setSaved] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "err" | "busy"; text: string } | null>(null);

  useEffect(() => setSaved(getAiKey()), []);

  async function save() {
    const key = value.trim();
    if (!key.startsWith("sk-ant-")) {
      setStatus({ kind: "err", text: "Une clé Claude commence par « sk-ant- »." });
      return;
    }
    setStatus({ kind: "busy", text: "Vérification de la clé…" });
    try {
      const { testKey } = await import("@/lib/vision");
      await testKey(key);
      setAiKey(key);
      setSaved(key);
      setValue("");
      setStatus({ kind: "ok", text: "Clé valide et enregistrée sur cet appareil. Le scanner utilise maintenant Claude." });
    } catch (e) {
      setStatus({ kind: "err", text: e instanceof Error ? e.message : "Clé non vérifiée." });
    }
  }

  return (
    <section id="analyse-photo" className="card mt-3 scroll-mt-4 space-y-3">
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Camera size={16} className="text-accent" /> Analyse photo des repas
          {saved && <span className="chip border-ok/40 text-ok">activée</span>}
        </p>
        <p className="mt-1 text-xs text-muted">
          Prends ton assiette en photo : Claude reconnaît les aliments et estime les grammages et les macros, sans rien peser. Il faut ta propre clé API
          Anthropic (environ 2 centimes par photo, facturés sur ton compte).
        </p>
      </div>

      {saved ? (
        <div className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
          <KeyRound size={14} className="text-muted" />
          <span className="flex-1 font-mono text-xs">{maskKey(saved)}</span>
          <button
            className="flex items-center gap-1 text-xs text-danger"
            onClick={() => {
              clearAiKey();
              setSaved(null);
              setStatus({ kind: "ok", text: "Clé supprimée de cet appareil : le scanner repasse en mode démo." });
            }}
          >
            <Trash2 size={12} /> Supprimer
          </button>
        </div>
      ) : (
        <>
          <ol className="list-decimal space-y-0.5 pl-5 text-xs text-muted">
            <li>
              Crée un compte sur <b className="text-text">platform.claude.com</b> et ajoute quelques euros de crédit (Billing).
            </li>
            <li>
              Dans <b className="text-text">API Keys</b>, crée une clé et copie-la.
            </li>
            <li>Colle-la ci-dessous. Conseil : fixe une limite de dépense mensuelle dans la console.</li>
          </ol>
          <div className="flex gap-2">
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              className="input font-mono text-sm"
              placeholder="sk-ant-…"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <button className="btn-primary shrink-0" disabled={!value.trim() || status?.kind === "busy"} onClick={save}>
              {status?.kind === "busy" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} OK
            </button>
          </div>
        </>
      )}
      {status && (
        <p className={`text-xs ${status.kind === "err" ? "text-danger" : status.kind === "ok" ? "text-ok" : "text-muted"}`}>{status.text}</p>
      )}
      <p className="text-[11px] text-muted">
        La clé reste uniquement dans ce navigateur (elle n&apos;est ni dans le code, ni sur GitHub, ni dans les sauvegardes). Les photos sont envoyées
        directement à Anthropic pour l&apos;analyse.
      </p>
    </section>
  );
}
