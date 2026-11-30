"use client";

import { asset } from "./basePath";

// Connexion Spotify sans serveur : OAuth « Authorization Code + PKCE » fait depuis le navigateur.
// Le Client ID (non secret) vient de l'appli Spotify créée par l'utilisateur ; tokens en localStorage de l'appareil.
const K = { client: "pdm-spotify-client", tokens: "pdm-spotify-tokens", verifier: "pdm-spotify-verifier", playlist: "pdm-spotify-gym" };
const SCOPES = "user-read-currently-playing user-read-playback-state user-modify-playback-state user-read-recently-played playlist-read-private";
const API = "https://api.spotify.com/v1";

interface Tokens {
  access: string;
  refresh: string;
  exp: number;
}

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* rien */
    }
  },
};

export const redirectUri = () => `${location.origin}${asset("/spotify/")}`;
export const getClientId = () => ls.get(K.client);
export const setClientId = (id: string) => ls.set(K.client, id.trim());
export const isConnected = () => !!ls.get(K.tokens);
export function disconnect() {
  ls.set(K.tokens, null);
  window.dispatchEvent(new Event("pdm-spotify"));
}

const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export async function startLogin() {
  const client = getClientId();
  if (!client) throw new Error("Client ID manquant");
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  ls.set(K.verifier, verifier);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const q = new URLSearchParams({
    client_id: client,
    response_type: "code",
    redirect_uri: redirectUri(),
    code_challenge_method: "S256",
    code_challenge: challenge,
    scope: SCOPES,
  });
  location.href = `https://accounts.spotify.com/authorize?${q}`;
}

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: getClientId() ?? "", ...body }),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j.error_description || j.error || `Spotify ${res.status}`);
  const old = ls.get(K.tokens);
  const t: Tokens = { access: j.access_token, refresh: j.refresh_token ?? (old ? JSON.parse(old).refresh : ""), exp: Date.now() + (j.expires_in - 60) * 1000 };
  ls.set(K.tokens, JSON.stringify(t));
  window.dispatchEvent(new Event("pdm-spotify"));
  return t;
}

/** Échange le code reçu au retour de Spotify. false si le code vient d'un autre navigateur (vérificateur absent). */
export async function finishLogin(code: string) {
  const verifier = ls.get(K.verifier);
  if (!verifier) return false;
  await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri(), code_verifier: verifier });
  ls.set(K.verifier, null);
  return true;
}

async function accessToken() {
  const raw = ls.get(K.tokens);
  if (!raw) throw new Error("not-connected");
  const t: Tokens = JSON.parse(raw);
  if (Date.now() < t.exp) return t.access;
  try {
    return (await tokenRequest({ grant_type: "refresh_token", refresh_token: t.refresh })).access;
  } catch (e) {
    disconnect();
    throw e;
  }
}

async function api(path: string, init: RequestInit = {}) {
  const res = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${await accessToken()}`, ...(init.body ? { "Content-Type": "application/json" } : {}) } });
  if (res.status === 401) {
    ls.set(K.tokens, JSON.stringify({ ...JSON.parse(ls.get(K.tokens)!), exp: 0 }));
  }
  return res;
}

export interface Track {
  title: string;
  artists: string;
  album: string;
  image: string | null;
  url: string;
  durationMs: number;
  progressMs: number;
  playing: boolean;
  device: string | null;
  recent?: boolean; // dernier morceau écouté (rien en cours)
}

interface SpItem {
  name: string;
  duration_ms: number;
  artists?: { name: string }[];
  album?: { name: string; images: { url: string; width: number }[] };
  show?: { name: string; images: { url: string }[] };
  images?: { url: string }[];
  external_urls: { spotify: string };
}

const toTrack = (it: SpItem, extra: Partial<Track>): Track => ({
  title: it.name,
  artists: it.artists?.map((a) => a.name).join(", ") ?? it.show?.name ?? "",
  album: it.album?.name ?? "",
  image: it.album?.images?.find((i) => i.width <= 320)?.url ?? it.album?.images?.[0]?.url ?? it.images?.[0]?.url ?? it.show?.images?.[0]?.url ?? null,
  url: it.external_urls.spotify,
  durationMs: it.duration_ms,
  progressMs: 0,
  playing: false,
  device: null,
  ...extra,
});

/** Morceau en cours (lecture sur n'importe quel appareil du compte), sinon le dernier écouté. */
export async function nowPlaying(): Promise<Track | null> {
  const res = await api("/me/player?additional_types=episode");
  if (res.status === 200) {
    const j = await res.json();
    if (j.item) return toTrack(j.item, { progressMs: j.progress_ms ?? 0, playing: !!j.is_playing, device: j.device?.name ?? null });
  } else if (res.status !== 204) {
    throw new Error(`Spotify ${res.status}`);
  }
  const r = await api("/me/player/recently-played?limit=1");
  if (!r.ok) return null;
  const it = (await r.json()).items?.[0]?.track;
  return it ? toTrack(it, { recent: true }) : null;
}

/** Commandes de lecture (Spotify Premium requis) : renvoie un message d'erreur lisible ou null. */
export async function control(action: "play" | "pause" | "next" | "previous", body?: object): Promise<string | null> {
  const method = action === "next" || action === "previous" ? "POST" : "PUT";
  const res = await api(`/me/player/${action}`, { method, body: body ? JSON.stringify(body) : undefined });
  if (res.ok) return null;
  if (res.status === 403) return "Les commandes à distance demandent Spotify Premium.";
  if (res.status === 404) return "Aucun appareil Spotify actif : ouvre Spotify sur ton téléphone.";
  return `Spotify a répondu ${res.status}.`;
}

export interface Playlist {
  id: string;
  name: string;
  image: string | null;
}
export async function myPlaylists(): Promise<Playlist[]> {
  const res = await api("/me/playlists?limit=50");
  if (!res.ok) throw new Error(`Spotify ${res.status}`);
  return ((await res.json()).items ?? [])
    .filter(Boolean)
    .map((p: { id: string; name: string; images?: { url: string }[] | null }) => ({ id: p.id, name: p.name, image: p.images?.[0]?.url ?? null }));
}
export const getGymPlaylist = (): Playlist | null => JSON.parse(ls.get(K.playlist) ?? "null");
export const setGymPlaylist = (p: Playlist | null) => {
  ls.set(K.playlist, p ? JSON.stringify(p) : null);
  window.dispatchEvent(new Event("pdm-spotify"));
};

/** Lance la playlist muscu : à distance si possible (Premium + appareil actif), sinon ouvre l'appli Spotify. */
export async function playGym(p: Playlist) {
  const err = await control("play", { context_uri: `spotify:playlist:${p.id}` }).catch(() => "x");
  if (err) location.href = `https://open.spotify.com/playlist/${p.id}`;
}

/** Signal de fin de repos dans les écouteurs : baisse le son 2,5 s puis le remet (Premium ; échec silencieux). */
export async function duckCue() {
  if (!isConnected()) return;
  try {
    const res = await api("/me/player");
    if (res.status !== 200) return;
    const j = await res.json();
    const v: number | undefined = j.device?.volume_percent;
    if (!j.is_playing || v === undefined || v === null || j.device?.supports_volume === false) return;
    const set = (p: number) => api(`/me/player/volume?volume_percent=${Math.round(p)}`, { method: "PUT" });
    const r = await set(Math.max(5, v * 0.25));
    if (!r.ok) return;
    await new Promise((ok) => setTimeout(ok, 2500));
    await set(v);
  } catch {
    /* rien */
  }
}
