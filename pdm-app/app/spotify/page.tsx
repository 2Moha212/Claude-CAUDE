"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { finishLogin } from "@/lib/spotify";

// Page de retour de Spotify (redirect URI) : échange le code contre les jetons.
export default function SpotifyCallback() {
  const [state, setState] = useState<"wait" | "ok" | "other" | "error">("wait");
  const [msg, setMsg] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const c = q.get("code");
    if (!c) {
      setState("error");
      setMsg(q.get("error") === "access_denied" ? "Connexion refusée." : "Aucun code reçu de Spotify.");
      return;
    }
    setCode(c);
    finishLogin(c)
      .then((ok) => {
        if (!ok) return setState("other");
        setState("ok");
        history.replaceState(null, "", location.pathname);
        setTimeout(() => (location.href = location.pathname.replace(/spotify\/$/, "")), 1200);
      })
      .catch((e) => {
        setState("error");
        setMsg(e instanceof Error ? e.message : String(e));
      });
  }, []);

  return (
    <>
      <PageHeader title="Spotify" />
      <div className="card text-sm">
        {state === "wait" && (
          <p className="flex items-center gap-2">
            <Loader2 size={16} className="animate-spin" /> Connexion à Spotify…
          </p>
        )}
        {state === "ok" && <p>✅ Spotify connecté ! Retour à l&apos;accueil…</p>}
        {state === "error" && (
          <>
            <p className="text-danger">Échec : {msg}</p>
            <Link href="/profil/#spotify" className="mt-2 block text-accent">
              Retour au Profil
            </Link>
          </>
        )}
        {state === "other" && (
          <>
            <p>
              Spotify t&apos;a renvoyé dans le navigateur au lieu de l&apos;appli. Copie ce code, puis colle-le dans l&apos;appli (Profil → Spotify → « J&apos;ai un code »)
              dans les 10 minutes :
            </p>
            <p className="mt-2 break-all rounded-lg bg-surface-2 p-2 font-mono text-xs">{code}</p>
            <button className="btn-primary mt-2 w-full" onClick={() => navigator.clipboard.writeText(code)}>
              <Copy size={16} /> Copier le code
            </button>
          </>
        )}
      </div>
    </>
  );
}
