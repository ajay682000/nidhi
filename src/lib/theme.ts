"use client";

// Site theme: "modern" (default, interactive), "minimal" (the original calm look)
// or "3d" (cinematic, scroll-driven 3D).
// The choice lives in localStorage and on <html data-theme>. An inline script in the
// root layout applies it before first paint, so there is no flash on load.

import { useSyncExternalStore } from "react";

import { DEFAULT_THEME, THEME_KEY, THEMES, type Theme } from "./theme-script";

export type { Theme };

const EVENT = "nidhi-theme-change";

const valid = (v: string | null): Theme => (THEMES.includes(v as Theme) ? (v as Theme) : DEFAULT_THEME);

function read(): Theme {
  return valid(document.documentElement.getAttribute("data-theme"));
}

export function setTheme(t: Theme) {
  const root = document.documentElement;
  // Brief cross-fade between themes, skipped when the user prefers less motion.
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const apply = () => {
    root.setAttribute("data-theme", t);
    try { localStorage.setItem(THEME_KEY, t); } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  if (!calm && doc.startViewTransition) doc.startViewTransition(apply);
  else apply();
}

function subscribe(cb: () => void) {
  // Another tab changed the theme: follow it here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_KEY) return;
    document.documentElement.setAttribute("data-theme", valid(e.newValue));
    cb();
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", onStorage); };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_THEME);
}
