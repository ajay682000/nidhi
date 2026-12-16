"use client";

import styles from "./reset.module.css";

/**
 * Puts a calculator's inputs back to their defaults. Shared by every theme: Minimal and Modern
 * use its own quiet style (it takes the calculator's text colour), the 3D theme passes a class.
 * It is disabled while the inputs already match the defaults.
 */
export default function ResetButton({ onReset, dirty, className, label = "Reset" }: {
  onReset: () => void;
  dirty: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <div className={styles.row}>
      <button type="button" className={className ?? styles.btn} onClick={onReset} disabled={!dirty}
        title={dirty ? "Put every value back to its default" : "Already showing the default values"}>
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 4v5h5" />
        </svg>
        {label}
      </button>
    </div>
  );
}
