import type { Metadata } from "next";
import Link from "next/link";
import styles from "./privacy.module.css";

export const metadata: Metadata = {
  title: "App privacy policy",
  description: "How the Nidhi app for Android and iPhone handles your data: it collects nothing, and what you type stays on your phone.",
};

// The app shows the same words (nidhi-mobile: src/content/about.ts), and both app stores link here. Change them together.
const UPDATED = "24 December 2026";
const CONTACT = "https://github.com/ajay682000/nidhi/issues";
const POLICY: [lead: string, text: string][] = [
  ["What we collect:", "nothing. Nidhi has no accounts, no ads, no analytics and no tracking, and we never receive what you type."],
  ["What stays on your phone:", "the last numbers you typed into each calculator, so they're there next time. The Reset button in a calculator puts back its starting numbers, and deleting the app deletes them all."],
  ["Phone backups:", "if you back up your iPhone or iPad, that backup can include the app's saved numbers. It's held by you and Apple, not by us. On Android the app is left out of backups."],
  ["Copying:", "a result goes to your phone's clipboard only when you tap a Copy button."],
  ["Links:", "links to official websites open in your browser, and those sites have their own privacy policies."],
  ["App stores:", "Apple and Google may give us totals such as installs, and crash reports if you've agreed to share them with developers. These don't include the numbers you type."],
  ["Children:", "the app is for a general audience and collects no data from anyone, children included."],
  ["Changes:", "if this policy changes, the new version and its date will appear here."],
];

export default function PrivacyPage() {
  return (
    <main className={styles.root}>
      <article className={styles.wrap}>
        <Link href="/" className={styles.back}>← Nidhi</Link>
        <h1>App privacy policy</h1>
        <p className={styles.lede}>This covers the Nidhi app for Android and iPhone. In force from {UPDATED}.</p>
        <dl className={styles.card}>
          {POLICY.map(([lead, text]) => (
            <div key={lead}>
              <dt>{lead.replace(":", "")}</dt>
              <dd>{text[0].toUpperCase() + text.slice(1)}</dd>
            </div>
          ))}
          <div>
            <dt>Contact</dt>
            <dd><a href={CONTACT}>Ask a question or report a problem</a> on GitHub.</dd>
          </div>
        </dl>
      </article>
    </main>
  );
}
