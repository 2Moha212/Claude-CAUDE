"use client";

import { useEffect, useState } from "react";
import { subscribe } from "./idb";
import { ensureReady } from "./seed";

/** Lit des données IndexedDB et relance la lecture à chaque modification. `undefined` pendant le chargement. */
export function useData<T>(fn: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  const [tick, setTick] = useState(0);

  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);

  useEffect(() => {
    let alive = true;
    ensureReady()
      .then(fn)
      .then((v) => {
        if (alive) setValue(v);
      })
      .catch((e) => console.error(e));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return value;
}
