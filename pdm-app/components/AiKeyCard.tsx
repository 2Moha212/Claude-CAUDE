"use client";

import { useEffect, useState } from "react";
import { Camera, Check, Copy, KeyRound, Loader2, Stethoscope, Trash2 } from "lucide-react";
import { clearKey, getKey, getPreferred, maskKey, setKey, setPreferred, type AiProvider } from "@/lib/aiKey";

const INFO: Record<AiProvider, { name: string; badge: string; prefixes: string[]; placeholder: string; steps: React.ReactNode[] }> = {
  gemini: {
    name: "Gemini (Google)",
    badge: "gratuit",
    // Google a plusieurs formats de clé (« AIza… », plus récemment « AQ.… ») : la validation réelle est faite par l'API.
    prefixes: [],
    placeholder: "Colle ta clé Gemini (AIza… ou AQ.…)",
    steps: [
      <>
        Va sur <b className="text-text">aistudio.google.com</b> et connecte-toi avec ton compte Google.
      </>,
      <>
        Clique sur <b className="text-text">Get API key</b>, puis <b className="text-text">Create API key</b>, et copie la clé (elle commence par « AIza » ou « AQ. » selon les comptes).
      </>,
      <>Colle-la ci-dessous. Pas de carte bancaire : tu restes sur l&apos;offre gratuite (quota par jour largement suffisant pour tes repas).</>,
    ],
  },
  claude: {
    name: "Claude (Anthropic)",
    badge: "≈ 2 cts / photo",
    prefixes: ["sk-ant-"],
    placeholder: "sk-ant-…",
    steps: [
      <>
        Crée un compte sur <b className="text-text">platform.claude.com</b> et ajoute un peu de crédit (Billing).
      </>,
      <>
        Dans <b className="text-text">API Keys</b>, crée une clé et copie-la.
      </>,
      <>Colle-la ci-dessous. Conseil : fixe une limite de dépense mensuelle dans la console.</>,
    ],
  },
};

/** Réglage de l'analyse photo : Gemini (gratuit, par défaut) ou Claude (payant), clés stockées sur l'appareil. */
export default function AiKeyCard() {
  const [tab, setTab] = useState<AiProvider>("gemini");
  const [keys, setKeys] = useState<Record<AiProvider, string | null>>({ gemini: null, claude: null });
  const [preferred, setPref] = useState<AiProvider>("gemini");
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "err" | "busy"; text: string } | null>(null);
  const [diag, setDiag] = useState<string[] | null>(null);
  const [diagBusy, setDiagBusy] = useState(false);

  async function runDiag() {
    const key = keys.gemini;
    if (!key) return;
    setDiagBusy(true);
    setDiag(null);
    try {
      const { diagnoseGemini } = await import("@/lib/visionGemini");
      setDiag(await diagnoseGemini(key));
    } catch (e) {
      setDiag([`Erreur : ${e instanceof Error ? e.message : String(e)}`]);
    } finally {
      setDiagBusy(false);
    }
  }

  useEffect(() => {
    setKeys({ gemini: getKey("gemini"), claude: getKey("claude") });
    setPref(getPreferred());
    if (!getKey("gemini") && getKey("claude")) setTab("claude");
  }, []);

  const info = INFO[tab];
  const saved = keys[tab];
  const active: AiProvider | null = keys[preferred] ? preferred : keys.gemini ? "gemini" : keys.claude ? "claude" : null;

  async function save() {
    const key = value.trim();
    if (/\s/.test(key) || key.length < 20) {
      setStatus({ kind: "err", text: "Cette clé paraît incomplète : recopie-la en entier, sans espace." });
      return;
    }
    if (info.prefixes.length && !info.prefixes.some((p) => key.startsWith(p))) {
      setStatus({ kind: "err", text: `Une clé ${info.name} commence par « ${info.prefixes[0]} ».` });
      return;
    }
    setStatus({ kind: "busy", text: "Vérification de la clé…" });
    try {
      if (tab === "gemini") await (await import("@/lib/visionGemini")).testGeminiKey(key);
      else await (await import("@/lib/vision")).testKey(key);
      setKey(tab, key);
      setPreferred(tab);
      setKeys((k) => ({ ...k, [tab]: key }));
      setPref(tab);
      setValue("");
      setStatus({ kind: "ok", text: `Clé valide, enregistrée sur cet appareil. Le scanner utilise maintenant ${info.name}.` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Clé non vérifiée.";
      setStatus({ kind: "err", text: msg });
      if (tab === "gemini" && /joindre|réseau/i.test(msg)) {
        // On enregistre quand même pour permettre le diagnostic et un nouvel essai plus tard.
        setKey("gemini", key);
        setKeys((k) => ({ ...k, gemini: key }));
      }
    }
  }

  return (
    <section id="analyse-photo" className="card mt-3 scroll-mt-4 space-y-3">
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Camera size={16} className="text-accent" /> Analyse photo des repas
          {active && <span className="chip border-ok/40 text-ok">{INFO[active].name.split(" ")[0]} activé</span>}
        </p>
        <p className="mt-1 text-xs text-muted">
          Prends ton assiette en photo : l&apos;IA reconnaît les aliments et estime grammages, calories et macros, sans rien peser.
        </p>
      </div>

      <div className="flex gap-1 rounded-xl border border-line bg-surface-2 p-1">
        {(["gemini", "claude"] as AiProvider[]).map((p) => (
          <button
            key={p}
            onClick={() => {
              setTab(p);
              setStatus(null);
              setValue("");
            }}
            className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium ${tab === p ? "bg-surface text-text" : "text-muted"}`}
          >
            {INFO[p].name.split(" ")[0]} <span className={p === "gemini" ? "text-ok" : "text-muted"}>· {INFO[p].badge}</span>
          </button>
        ))}
      </div>

      {saved ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
            <KeyRound size={14} className="text-muted" />
            <span className="flex-1 font-mono text-xs">{maskKey(saved)}</span>
            <button
              className="flex items-center gap-1 text-xs text-danger"
              onClick={() => {
                clearKey(tab);
                setKeys((k) => ({ ...k, [tab]: null }));
                setStatus({ kind: "ok", text: `Clé ${info.name} supprimée de cet appareil.` });
              }}
            >
              <Trash2 size={12} /> Supprimer
            </button>
          </div>
          {tab === "gemini" && (
            <button className="btn-ghost w-full py-2 text-xs" onClick={runDiag} disabled={diagBusy}>
              {diagBusy ? <Loader2 size={14} className="animate-spin" /> : <Stethoscope size={14} />} {diagBusy ? "Diagnostic en cours (≈ 20 s)…" : "Diagnostic (si la photo ne marche pas)"}
            </button>
          )}
          {diag && tab === "gemini" && (
            <div className="space-y-2 rounded-xl bg-surface-2 p-2.5">
              <pre className="whitespace-pre-wrap break-words font-mono text-[10px] leading-snug text-muted">{diag.join("\n")}</pre>
              <button
                className="flex items-center gap-1 text-xs text-accent"
                onClick={() => navigator.clipboard?.writeText(diag.join("\n")).catch(() => null)}
              >
                <Copy size={12} /> Copier le résultat (sans la clé) pour l&apos;envoyer
              </button>
            </div>
          )}
          {active !== tab && (
            <button
              className="btn-ghost w-full py-2 text-xs"
              onClick={() => {
                setPreferred(tab);
                setPref(tab);
              }}
            >
              Utiliser {info.name} pour le scanner
            </button>
          )}
        </div>
      ) : (
        <>
          <ol className="list-decimal space-y-0.5 pl-5 text-xs text-muted">
            {info.steps.map((st, i) => (
              <li key={i}>{st}</li>
            ))}
          </ol>
          <div className="flex gap-2">
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              className="input font-mono text-sm"
              placeholder={info.placeholder}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <button className="btn-primary shrink-0" disabled={!value.trim() || status?.kind === "busy"} onClick={save}>
              {status?.kind === "busy" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} OK
            </button>
          </div>
        </>
      )}
      {status && <p className={`text-xs ${status.kind === "err" ? "text-danger" : status.kind === "ok" ? "text-ok" : "text-muted"}`}>{status.text}</p>}
      <p className="text-[11px] text-muted">
        {tab === "gemini"
          ? "Offre gratuite de Google : les photos peuvent être utilisées par Google pour améliorer ses modèles. "
          : "Facturé sur ton compte Anthropic. "}
        La clé reste uniquement dans ce navigateur (ni dans le code, ni sur GitHub, ni dans les sauvegardes).
      </p>
    </section>
  );
}
