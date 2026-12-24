import styles from "./AndroidApp.module.css";

/** Always opens the newest version of the app (ajay682000/nidhi-mobile), so it never needs updating. */
export const ANDROID_APP = "https://github.com/ajay682000/nidhi-mobile/releases/latest";

/** The link near the top of the home page, in all three themes. */
export default function AndroidApp() {
  return (
    <p className={styles.row}><a href={ANDROID_APP} className={styles.link}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
        <path d="M7 2.5h10a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 20V4A1.5 1.5 0 0 1 7 2.5ZM12 7v7m-3-3 3 3 3-3M10.5 18h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Get the Android app
    </a></p>
  );
}
