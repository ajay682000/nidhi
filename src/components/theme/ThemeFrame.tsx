"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { TOOLS } from "@/lib/tools";
import Scene3D from "@/components/three/Scene3D";
import CalcMenu from "./CalcMenu";
import ModernNav from "./ModernNav";
import ThemeSwitch from "./ThemeSwitch";
import styles from "./theme.module.css";

// Home glows in Nidhi's own teal and marigold; each calculator in its own colours.
const HOME = { bg: "#0b5d63", fg: "#f2a93b" };

/** HSL saturation × a lightness bell: how "colourful" a hex colour reads. */
function vivid(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  return s * (1 - Math.abs(l - 0.55));
}

/**
 * Wraps every page. In the Modern and 3D themes it adds the glass navigation and a
 * living aurora backdrop tinted with the page's colours; the 3D theme adds a WebGL
 * coin scene and scroll-driven 3D motion on top. In the Minimal theme it only adds
 * a small floating calculators menu and theme switch on calculator pages (the home bar carries its own).
 */
export default function ThemeFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const tool = TOOLS.find((t) => t.href === path);
  const accent = tool ?? HOME;
  // --a/--b are the page's two colours; --g is whichever is more vivid, for glows and focus.
  const glow = vivid(accent.fg) > vivid(accent.bg) ? accent.fg : accent.bg;
  const vars = { ["--a" as string]: accent.bg, ["--b" as string]: accent.fg, ["--g" as string]: glow };
  const aurora = useRef<HTMLDivElement>(null);

  // The aurora leans gently toward the pointer.
  useEffect(() => {
    const el = aurora.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--px", `${(e.clientX / window.innerWidth) * 100}%`);
        el.style.setProperty("--py", `${(e.clientY / window.innerHeight) * 100}%`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);

  return (
    <>
      <div ref={aurora} className="nd-aurora nd-fancy" style={vars} aria-hidden>
        <i /><i /><i />
      </div>
      <Scene3D accent={glow} />
      <ModernNav tool={tool} />
      {path !== "/" && (
        <div className={`${styles.floatSwitch} nd-minimal-only`}>
          <CalcMenu />
          <ThemeSwitch />
        </div>
      )}
      <div className="nd-frame" style={vars} data-page={tool ? "calc" : path === "/" ? "home" : "other"}>
        {children}
      </div>
    </>
  );
}
