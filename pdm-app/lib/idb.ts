"use client";

import type { NewRow, TableName, Tables } from "./types";

// Base IndexedDB minimale : toutes les données restent dans le navigateur de l'utilisateur.

const DB_NAME = "pdm-tracker";
const DB_VERSION = 7; // v7 : aliments perso ; v6 : photos de progression, révisions ; v2 : courses et rappels ; v3 : sommeil ; v4 : eau ; v5 : séances faites / pas faites
export const TABLES: TableName[] = [
  "profile",
  "weightLogs",
  "foodEntries",
  "pantry",
  "expenses",
  "exercises",
  "templates",
  "templateExercises",
  "workouts",
  "sets",
  "activities",
  "events",
  "shopping",
  "todos",
  "sleep",
  "water",
  "checks",
  "photos",
  "study",
  "myFoods",
];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const t of TABLES) {
        if (!db.objectStoreNames.contains(t)) db.createObjectStore(t, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function store(t: TableName, mode: IDBTransactionMode) {
  const db = await openDb();
  return db.transaction(t, mode).objectStore(t);
}

export async function all<T extends TableName>(t: T): Promise<Tables[T][]> {
  return wrap((await store(t, "readonly")).getAll()) as Promise<Tables[T][]>;
}

export async function get<T extends TableName>(t: T, id: number): Promise<Tables[T] | undefined> {
  return wrap((await store(t, "readonly")).get(id)) as Promise<Tables[T] | undefined>;
}

export async function add<T extends TableName>(t: T, row: NewRow<T>): Promise<number> {
  const id = (await wrap((await store(t, "readwrite")).add(row))) as number;
  return id;
}

/** Insère ou remplace une ligne complète (avec son id). */
export async function put<T extends TableName>(t: T, row: Tables[T]): Promise<void> {
  await wrap((await store(t, "readwrite")).put(row));
}

export async function update<T extends TableName>(t: T, id: number, patch: Partial<Tables[T]>): Promise<void> {
  const cur = await get(t, id);
  if (!cur) return;
  await put(t, { ...cur, ...patch, id } as Tables[T]);
}

export async function remove(t: TableName, id: number): Promise<void> {
  await wrap((await store(t, "readwrite")).delete(id));
}

export async function clearAll(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(TABLES, "readwrite");
  for (const t of TABLES) tx.objectStore(t).clear();
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function addMany<T extends TableName>(t: T, rows: (NewRow<T> | Tables[T])[]): Promise<void> {
  if (rows.length === 0) return;
  const db = await openDb();
  const tx = db.transaction(t, "readwrite");
  const s = tx.objectStore(t);
  for (const r of rows) s.put(r);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ---------- Notification des changements (rafraîchit les écrans, y compris dans les autres onglets) ----------

const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

function getChannel() {
  if (!channel && typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel("pdm-tracker");
    channel.onmessage = () => listeners.forEach((l) => l());
  }
  return channel;
}

export function subscribe(fn: () => void) {
  getChannel();
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function notify() {
  listeners.forEach((l) => l());
  getChannel()?.postMessage("change");
}
