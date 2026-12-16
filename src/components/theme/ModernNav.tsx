"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import type { Tool } from "@/lib/tools";
import { useCalcMenu } from "./CalcMenu";
import ThemeSwitch from "./ThemeSwitch";
import styles from "./theme.module.css";

/** Floating glass navigation for the Modern and 3D themes: brand, where you are, every calculator, theme switch. */
export default function ModernNav({ tool }: { tool?: Tool }) {
  const { open, button, panel } = useCalcMenu();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <div className={`${styles.navWrap} nd-fancy`} data-scrolled={scrolled || open || undefined}>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/" className={styles.navBrand} aria-label="Nidhi home">
          <LogoMark size={26} filled />
          <span>Nidhi</span>
        </Link>
        {tool && (
          <span className={styles.crumb}>
            <span aria-hidden>/</span>
            <span className={styles.crumbTile} style={{ background: tool.bg, color: tool.fg }} aria-hidden>{tool.code.slice(0, 3)}</span>
            <span className={styles.crumbText}>{tool.title}</span>
          </span>
        )}
        <span className={styles.navSpacer} />
        {button}
        <ThemeSwitch className={styles.navSwitch} />
      </nav>
      {panel}
    </div>
  );
}
