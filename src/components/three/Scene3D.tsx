"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useTheme } from "@/lib/theme";
import type { CoinScene } from "./coinScene";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

const RM = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => { const q = window.matchMedia(RM); q.addEventListener("change", cb); return () => q.removeEventListener("change", cb); },
    () => window.matchMedia(RM).matches,
    () => false,
  );
}

type Target = { el: HTMLElement; kind: "swing" | "recede" | "zoom" };

/**
 * True once React has hydrated an element. Inline styles written before that
 * would not match the server HTML, so the engine waits. React tags hydrated
 * nodes with a "__reactFiber$…" key; that is internal, so after 3 seconds the
 * engine stops waiting for it.
 */
const live = new WeakSet<HTMLElement>();
const seen = new WeakMap<HTMLElement, number>();
function hydrated(el: HTMLElement) {
  if (live.has(el)) return true;
  const now = performance.now();
  if (!seen.has(el)) seen.set(el, now);
  if (Object.keys(el).some((k) => k.startsWith("__reactFiber$")) || now - seen.get(el)! > 3000) {
    live.add(el);
    return true;
  }
  return false;
}

/** Everything on the page that moves through 3D space as you scroll. */
function targets(): Target[] {
  const out: Target[] = [];
  // the shared calculator; skipped when the page has its own 3D view (then it is hidden)
  const root = document.querySelector<HTMLElement>('.nd-frame[data-page="calc"] > main > div:last-child:not(.nd-3d-only ~ *)');
  if (root) {
    for (const el of Array.from(root.children) as HTMLElement[]) {
      if (hydrated(el)) out.push({ el, kind: el.tagName === "HEADER" ? "recede" : "swing" });
    }
  }
  document.querySelectorAll<HTMLElement>("[data-3d]").forEach((el) => {
    const k = el.dataset["3d"];
    if ((k === "swing" || k === "zoom" || k === "recede") && hydrated(el)) out.push({ el, kind: k });
  });
  return out;
}

/**
 * The 3D theme's engine: a WebGL coin scene behind the page, and scroll-driven
 * 3D motion for the page itself. Content swings in from the right out of depth,
 * headers tip back into the distance, and everything leans with the speed of
 * your scroll, then settles flat so forms stay easy to use.
 */
export default function Scene3D({ accent }: { accent: string }) {
  const theme = useTheme();
  const calm = useReducedMotion();
  const on = theme === "3d" && !calm;
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CoinScene | null>(null);

  // WebGL scene, loaded on demand.
  useEffect(() => {
    if (!on || !canvas.current) return;
    let alive = true;
    const el = canvas.current;
    import("./coinScene").then(({ createCoinScene }) => {
      if (!alive) return;
      try { scene.current = createCoinScene(el, accent); }
      catch { /* no WebGL: the page still works without the scene */ }
    });
    return () => { alive = false; scene.current?.dispose(); scene.current = null; };
    // accent changes are applied below without rebuilding the scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);

  useEffect(() => { scene.current?.setAccent(accent); }, [accent]);

  // DOM motion.
  useEffect(() => {
    if (!on) return;
    let raf = 0, last = window.scrollY, vel = 0;
    const touched = new Set<HTMLElement>();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const y = window.scrollY, vh = window.innerHeight, vw = window.innerWidth;
      vel += ((y - last) - vel) * 0.18;
      last = y;
      const lean = clamp(vel * 0.06, -5, 5);
      const list = targets();
      const rects = list.map((t) => t.el.getBoundingClientRect());
      list.forEach((t, i) => {
        const r = rects[i];
        let tf = "", op = "";
        if (t.kind === "recede") {
          // tip back into the distance as it scrolls away under the nav
          const s = clamp(-r.top / Math.max(1, r.height + 80) + 0.25);
          if (s > 0.001) { tf = `perspective(1200px) translate3d(0, ${s * 40}px, ${-s * 280}px) rotateX(${s * 32}deg)`; op = String(1 - s * 0.75); }
        } else {
          // swing in from the right, out of depth
          const k = ease(clamp((vh - r.top) / (vh * 0.6)));
          const left = 1 - k;
          const z = t.kind === "zoom" ? -900 * left : -520 * left;
          const x = t.kind === "zoom" ? 0 : Math.min(260, vw * 0.22) * left;
          const ry = t.kind === "zoom" ? 0 : -34 * left;
          const rx = t.kind === "zoom" ? 18 * left : 0;
          if (left > 0.001 || Math.abs(lean) > 0.05) {
            tf = `perspective(1600px) translate3d(${x}px, ${left * 60}px, ${z}px) rotateY(${ry}deg) rotateX(${rx + lean}deg)`;
            op = left > 0.001 ? String(0.15 + 0.85 * k) : "";
          }
        }
        if (t.el.style.transform !== tf) t.el.style.transform = tf;
        if (t.el.style.opacity !== op) t.el.style.opacity = op;
        if (tf) touched.add(t.el);
      });
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      touched.forEach((el) => { el.style.transform = ""; el.style.opacity = ""; });
    };
  }, [on]);

  return on ? <canvas ref={canvas} className="nd-scene" aria-hidden /> : null;
}
