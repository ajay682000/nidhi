"use client";

import { setTheme, useTheme, type Theme } from "@/lib/theme";
import styles from "./theme.module.css";

const OPTIONS: { id: Theme; label: string; icon: React.ReactNode }[] = [
  {
    id: "minimal",
    label: "Minimal",
    icon: (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
        <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 6.5h6M5 9.5h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "modern",
    label: "Modern",
    icon: (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
        <path d="M8 1.5c.5 3.2 1.8 4.6 5 5-3.2.5-4.5 1.8-5 5-.5-3.2-1.8-4.5-5-5 3.2-.4 4.5-1.8 5-5Z" fill="currentColor" />
        <circle cx="13" cy="12.5" r="1.3" fill="currentColor" />
      </svg>
    ),
  },
];

/** Segmented control that flips the whole site between the Minimal and Modern themes. */
export default function ThemeSwitch({ className }: { className?: string }) {
  const theme = useTheme();
  return (
    <div className={`${styles.switch} ${className ?? ""}`} role="radiogroup" aria-label="Site theme" data-on={theme}>
      <span className={styles.thumb} aria-hidden />
      {OPTIONS.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={theme === o.id} data-id={o.id}
          onClick={() => theme !== o.id && setTheme(o.id)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            const next: Theme = theme === "modern" ? "minimal" : "modern";
            setTheme(next);
            e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-id="${next}"]`)?.focus();
          }}
          tabIndex={theme === o.id ? 0 : -1}>
          {o.icon}<span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
