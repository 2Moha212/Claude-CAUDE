"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, ListMusic, Music2, Pause, Play, SkipBack, SkipForward, Unplug } from "lucide-react";
import {
  control,
  disconnect,
  finishLogin,
  getClientId,
  getGymPlaylist,
  isConnected,
  myPlaylists,
  nowPlaying,
  playGym,
  redirectUri,
  setClientId,
  setGymPlaylist,
  startLogin,
  type Playlist,
  type Track,
} from "@/lib/spotify";

const GREEN = "#1DB954";

function useSpotifyState() {
  const [connected, setConnected] = useState<boolean | null>(null);
  useEffect(() => {
    const up = () => setConnected(isConnected());
    up();
    window.addEventListener("pdm-spotify", up);
    window.addEventListener("storage", up);
    return () => {
      window.removeEventListener("pdm-spotify", up);
      window.removeEventListener("storage", up);
    };
  }, []);
  return connected;
}

/** Morceau en cours, relu toutes les 10 s (app visible) ; la barre de progression avance seule entre deux lectures. */
function useNowPlaying(enabled: boolean) {
  const [track, setTrack] = useState<Track | null | undefined>(undefined);
  const [readAt, setReadAt] = useState(0);
  const [, tick] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled || document.visibilityState !== "visible") return;
    try {
      setTrack(await nowPlaying());
      setReadAt(Date.now());
      setError(null);
    } catch (e) {
      setError(e instanceof Error && e.message === "not-connected" ? null : "Spotify ne répond pas.");
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    refresh();
    const t = setInterval(refresh, 10_000);
    const s = setInterval(() => tick((n) => n + 1), 1000);
    const onVis = () => refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      clearInterval(s);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled, refresh]);

  const progress = track ? Math.min(track.durationMs, track.progressMs + (track.playing ? Date.now() - readAt : 0)) : 0;
  return { track, progress, error, refresh, setTrack };
}

const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

/** Carte « En écoute » (accueil, écran de séance). Rien si Spotify n'est pas configuré, sauf `invite`. */
export default function SpotifyCard({ invite = false }: { invite?: boolean }) {
  const connected = useSpotifyState();
  const { track, progress, error, refresh, setTrack } = useNowPlaying(!!connected);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const gym = typeof window !== "undefined" ? getGymPlaylist() : null;

  if (connected === null) return null;
  if (!connected)
    return invite ? (
      <Link href="/profil/#spotify" className="card mt-3 flex items-center gap-3 border-[#1DB954]/50 py-3" data-testid="spotify-invite">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg" style={{ background: GREEN }}>
          <Music2 size={24} className="text-black" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Spotify · En écoute</span>
          <span className="block text-xs text-muted">Connecte ton compte pour voir ta musique ici en direct</span>
        </span>
        <span className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-black" style={{ background: GREEN }}>
          Connecter
        </span>
      </Link>
    ) : null;

  const act = async (a: "play" | "pause" | "next" | "previous") => {
    setBusy(true);
    if (track && (a === "play" || a === "pause")) setTrack({ ...track, playing: a === "play" });
    const err = await control(a).catch(() => "Spotify ne répond pas.");
    setMsg(err);
    setBusy(false);
    setTimeout(refresh, 600);
  };

  return (
    <section className="card mt-3 overflow-hidden p-0" data-testid="spotify-card">
      <div className="flex items-center gap-3 p-3">
        {track?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={track.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-surface-2">
            <Music2 size={24} style={{ color: GREEN }} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[10px] font-semibold uppercase" style={{ color: GREEN }}>
            {track?.playing ? (
              <>
                <span className="flex h-2.5 items-end gap-[2px]">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="w-[2px] animate-pulse rounded-full" style={{ background: GREEN, height: `${[60, 100, 40][i]}%`, animationDelay: `${i * 150}ms` }} />
                  ))}
                </span>
                En écoute{track.device ? ` · ${track.device}` : ""}
              </>
            ) : track?.recent ? (
              "Dernière écoute"
            ) : track ? (
              "En pause"
            ) : (
              "Spotify"
            )}
          </p>
          {track === undefined ? (
            <p className="mt-1 text-sm text-muted">Chargement…</p>
          ) : !track ? (
            <p className="mt-1 text-sm text-muted">{error ?? "Rien en cours de lecture."}</p>
          ) : (
            <>
              <a href={track.url} target="_blank" rel="noreferrer" className="block truncate font-semibold">
                {track.title}
              </a>
              <p className="truncate text-xs text-muted">{track.artists}</p>
            </>
          )}
        </div>
        {track && !track.recent && (
          <div className="flex shrink-0 items-center">
            <button className="p-1.5 text-muted active:text-text" aria-label="Précédent" disabled={busy} onClick={() => act("previous")}>
              <SkipBack size={18} />
            </button>
            <button
              className="flex h-9 w-9 items-center justify-center rounded-full text-black"
              style={{ background: GREEN }}
              aria-label={track.playing ? "Pause" : "Lecture"}
              disabled={busy}
              onClick={() => act(track.playing ? "pause" : "play")}
            >
              {track.playing ? <Pause size={18} fill="black" /> : <Play size={18} fill="black" />}
            </button>
            <button className="p-1.5 text-muted active:text-text" aria-label="Suivant" disabled={busy} onClick={() => act("next")}>
              <SkipForward size={18} />
            </button>
          </div>
        )}
      </div>
      {track && !track.recent && (
        <div className="flex items-center gap-2 px-3 pb-2 text-[10px] tabular-nums text-muted">
          <span>{mmss(progress)}</span>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full" style={{ width: `${(progress / Math.max(1, track.durationMs)) * 100}%`, background: GREEN }} />
          </div>
          <span>{mmss(track.durationMs)}</span>
        </div>
      )}
      {(msg || (gym && !track?.playing)) && (
        <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-xs">
          {msg && <span className="flex-1 text-warn">{msg}</span>}
          {gym && !track?.playing && (
            <button className="ml-auto flex items-center gap-1 font-semibold" style={{ color: GREEN }} onClick={() => playGym(gym)}>
              <ListMusic size={14} /> Lancer « {gym.name} »
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** Réglages Spotify (Profil) : Client ID, connexion, playlist muscu. */
export function SpotifySettings() {
  const connected = useSpotifyState();
  const [client, setClient] = useState("");
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [lists, setLists] = useState<Playlist[] | null>(null);
  const [gym, setGym] = useState<Playlist | null>(null);
  const [uri, setUri] = useState("");

  useEffect(() => {
    setClient(getClientId() ?? "");
    setGym(getGymPlaylist());
    setUri(redirectUri());
  }, []);

  useEffect(() => {
    if (connected) myPlaylists().then(setLists).catch(() => setLists([]));
  }, [connected]);

  const connect = async () => {
    setErr(null);
    if (!/^[0-9a-f]{32}$/i.test(client.trim())) return setErr("Le Client ID fait 32 caractères (chiffres et lettres a-f).");
    setClientId(client);
    await startLogin();
  };

  return (
    <section id="spotify" className="card mt-3 space-y-3 text-sm">
      <h2 className="flex items-center gap-2 font-semibold">
        <Music2 size={18} style={{ color: GREEN }} /> Spotify
        {connected && (
          <span className="ml-auto flex items-center gap-1 text-xs" style={{ color: GREEN }}>
            <Check size={14} /> connecté
          </span>
        )}
      </h2>

      {connected ? (
        <>
          <p className="text-muted">La carte « En écoute » s&apos;affiche sur l&apos;accueil et pendant tes séances.</p>
          <label className="block">
            <span className="label">Playlist muscu (bouton « Lancer » pendant la séance)</span>
            <select
              className="input mt-1 w-full"
              value={gym?.id ?? ""}
              onChange={(e) => {
                const p = lists?.find((l) => l.id === e.target.value) ?? null;
                setGymPlaylist(p);
                setGym(p);
              }}
            >
              <option value="">— Aucune —</option>
              {lists === null && <option disabled>Chargement…</option>}
              {lists?.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <button className="flex items-center gap-1 text-xs text-muted active:text-danger" onClick={disconnect}>
            <Unplug size={12} /> Déconnecter Spotify
          </button>
        </>
      ) : (
        <>
          <p className="text-muted">Affiche ce que tu écoutes en direct (pochette, titre, artiste) avec pause / suivant. Gratuit, une seule fois ~3 min :</p>
          <ol className="list-decimal space-y-1.5 pl-5 text-muted">
            <li>
              Va sur <b className="text-text">developer.spotify.com/dashboard</b>, connecte-toi avec ton compte Spotify et clique <b className="text-text">Create app</b>.
            </li>
            <li>
              Nom : « PDM Tracker ». Dans <b className="text-text">Redirect URIs</b>, colle exactement :
              <span className="mt-1 block break-all rounded-lg bg-surface-2 p-2 font-mono text-[11px] text-text">{uri}</span>
              Coche <b className="text-text">Web API</b>, accepte les conditions, <b className="text-text">Save</b>.
            </li>
            <li>
              Ouvre l&apos;app créée → <b className="text-text">Settings</b> → copie le <b className="text-text">Client ID</b> et colle-le ici :
            </li>
          </ol>
          <input className="input w-full font-mono" placeholder="Client ID (32 caractères)" value={client} onChange={(e) => setClient(e.target.value)} />
          <button className="btn w-full font-semibold text-black" style={{ background: GREEN }} onClick={connect}>
            <Music2 size={16} /> Connecter Spotify
          </button>
          {err && <p className="text-xs text-danger">{err}</p>}
          <button className="text-xs text-muted underline" onClick={() => setShowCode(!showCode)}>
            J&apos;ai un code (Spotify m&apos;a renvoyé dans Safari)
          </button>
          {showCode && (
            <div className="flex gap-2">
              <input className="input flex-1 font-mono" placeholder="Colle le code" value={code} onChange={(e) => setCode(e.target.value)} />
              <button
                className="btn-primary"
                onClick={async () => {
                  setErr(null);
                  try {
                    if (!(await finishLogin(code.trim()))) setErr("Relance « Connecter Spotify » depuis l'appli d'abord.");
                  } catch (e) {
                    setErr(e instanceof Error ? e.message : String(e));
                  }
                }}
              >
                OK
              </button>
            </div>
          )}
          <p className="text-[11px] text-muted">
            <ExternalLink size={10} className="inline" /> Le Client ID n&apos;est pas secret ; la connexion reste sur ce téléphone. Pause / suivant depuis l&apos;appli
            demandent Spotify Premium (l&apos;affichage marche sans).
          </p>
        </>
      )}
    </section>
  );
}
