"use client";

// Helpers shared by the 3D theme's calculator pages: reduced-motion, a per-frame
// loop, scroll progress through pinned sections, and quieting the coin field.

import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { stage } from "./stage";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 → 1 as p goes from a to b. */
export const rise = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** Lets CSS custom properties through React's style typing. */
export const vars = (o: Record<string, string | number>) => o as CSSProperties;

const REDUCE = "(prefers-reduced-motion: reduce)";
const subMotion = (cb: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
/** True unless the person asked for reduced motion. */
export const useMotion = () => useSyncExternalStore(subMotion, () => !window.matchMedia(REDUCE).matches, () => true);

/** Calls `cb` on every animation frame while `on`. The latest `cb` is always used. */
export function useFrame(cb: () => void, on: boolean) {
  const f = useRef(cb);
  useEffect(() => { f.current = cb; });
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const tick = () => { raf = requestAnimationFrame(tick); f.current(); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}

/** Progress, 0 → 1, through a tall section whose child is pinned for its height. */
export function pinProgress(el: HTMLElement | null) {
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - window.innerHeight));
}

/** Pushes the drifting coins back while any of these sections fills the middle of the screen. */
export function useQuiet(refs: RefObject<HTMLElement | null>[], on: boolean) {
  useFrame(() => {
    const vh = window.innerHeight;
    stage.quiet = refs.some((r) => {
      const b = r.current?.getBoundingClientRect();
      return !!b && b.top < vh * 0.55 && b.bottom > vh * 0.45;
    }) ? 1 : 0;
  }, on);
  useEffect(() => () => { stage.quiet = 0; }, []);
}

/** Cross-fades hero steps: `show[i]` is 0 → 1 for step i. */
export function fadeSteps(steps: (HTMLElement | null)[], show: number[]) {
  steps.forEach((st, i) => {
    if (!st) return;
    const o = show[i] ?? 0;
    st.style.opacity = String(o);
    st.style.transform = `translate3d(0, ${((1 - o) * (i === 0 ? -36 : 36)).toFixed(1)}px, 0)`;
    st.style.filter = o > 0.98 ? "" : `blur(${((1 - o) * 7).toFixed(1)}px)`;
    st.style.visibility = o < 0.01 ? "hidden" : "visible";
  });
}

/** Drag helper: calls move(dx, dy) as the pointer moves, end(moved) when released. */
export function drag(e: { clientX: number; clientY: number }, move: (dx: number, dy: number) => void, end?: (moved: boolean) => void) {
  const x0 = e.clientX, y0 = e.clientY;
  let moved = false;
  const mv = (ev: PointerEvent) => {
    const dx = ev.clientX - x0, dy = ev.clientY - y0;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    move(dx, dy);
  };
  const up = () => {
    window.removeEventListener("pointermove", mv);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    end?.(moved);
  };
  window.addEventListener("pointermove", mv);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}
