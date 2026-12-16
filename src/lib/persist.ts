"use client";

// Small saved stores for calculator inputs, shared by every theme's UI.
// Each store lives at module level and is saved to localStorage, so the Minimal/Modern
// calculator and the 3D one always show the same numbers, even when both are mounted.
// The server (and the first client render) sees the defaults; saved values follow.

import { useMemo, useSyncExternalStore } from "react";

export function persisted<T extends object>(key: string, defaults: T) {
  let state = defaults;
  let loaded = false;
  const subs = new Set<() => void>();
  const snapshot = () => {
    if (!loaded) {
      loaded = true;
      try {
        const v = JSON.parse(localStorage.getItem(key) || "null");
        if (v) state = { ...defaults, ...v };
      } catch {}
    }
    return state;
  };
  const subscribe = (cb: () => void) => {
    subs.add(cb);
    return () => { subs.delete(cb); };
  };
  const write = (next: T) => {
    state = next;
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    subs.forEach((f) => f());
  };
  const set = (patch: Partial<T>) => write({ ...snapshot(), ...patch });
  // back to the defaults, and forget the saved copy so future default changes apply
  const reset = () => {
    loaded = true;
    state = defaults;
    try { localStorage.removeItem(key); } catch {}
    subs.forEach((f) => f());
  };

  return function usePersisted() {
    const s = useSyncExternalStore(subscribe, snapshot, () => defaults);
    const dirty = useIsDirty(s, defaults);
    return [s, set, reset, dirty] as const;
  };
}

const never = () => () => {};
export const FALLBACK_TODAY = new Date(2026, 0, 1); // the server's stand-in; the real date replaces it after hydration
let todayCache: Date | null = null;
const getToday = () => {
  if (!todayCache) { const t = new Date(); todayCache = new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  return todayCache;
};

/** Today at midnight on the client; a fixed stand-in on the server. */
export const useToday = () => useSyncExternalStore(never, getToday, () => FALLBACK_TODAY);
/** False while hydrating, so text that depends on today's date renders only on the client. */
export const useHydrated = () => useSyncExternalStore(never, () => true, () => false);

/** True when the inputs differ from their defaults, so a Reset button has something to do. */
export function useIsDirty<T>(s: T, defaults: T) {
  return useMemo(() => s !== defaults && JSON.stringify(s) !== JSON.stringify(defaults), [s, defaults]);
}
