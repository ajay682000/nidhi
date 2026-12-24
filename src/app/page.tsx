import { LogoMark } from "@/components/brand/Logo";
import AndroidApp, { ANDROID_APP } from "@/components/home/AndroidApp";
import Link from "next/link";
import HomeTools from "@/components/home/HomeTools";
import Home3D from "@/components/home3d/Home3D";
import ModernHome from "@/components/modern-home/ModernHome";
import CalcMenu from "@/components/theme/CalcMenu";
import ThemeSwitch from "@/components/theme/ThemeSwitch";
import themeStyles from "@/components/theme/theme.module.css";
import { TOOLS } from "@/lib/tools";
import styles from "@/components/home/home.module.css";

// All three themes are rendered; the theme on <html> decides which one shows, so there is no flash.
export default function Home() {
  return (
    <>
      <div className="nd-modern-only flex flex-1 flex-col"><ModernHome /></div>
      <div className="nd-3d-only flex flex-1 flex-col"><Home3D /></div>
      <div className="nd-minimal-only flex flex-1 flex-col"><MinimalHome /></div>
    </>
  );
}

function MinimalHome() {
  return (
    <div className={styles.root}>
      <header className={styles.bar}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.brand} aria-label="Nidhi home">
            <LogoMark size={34} filled />
            <span className={styles.word}>Nidhi<small>Money calculators for India</small></span>
          </Link>
          <span className={styles.barEnd}>
            <span className={styles.barNote}>{TOOLS.length} calculators · FY 2026-27</span>
            <span className={themeStyles.minimalBar}>
              <CalcMenu />
              <ThemeSwitch />
            </span>
          </span>
        </div>
      </header>

      <main className={styles.wrap}>
        <section className={styles.hero}>
          <div>
            <p className={styles.kicker}>Money maths for India</p>
            <h1>Know your numbers <em>before</em> you sign.</h1>
            <p className={styles.lede}>
              Clear, honest calculators for deposits, loans, investments, tax and your salary.
              Every result shows its working, and follows the latest Indian rules.
            </p>
            <ul className={styles.points}>
              <li><b>{TOOLS.length}</b> calculators</li>
              <li><b>Shows</b> the working</li>
              <li><b>Private:</b> inputs stay on your device</li>
            </ul>
            <AndroidApp />
          </div>

          <div className={styles.receipt} aria-hidden>
            <div className={styles.rHead}><LogoMark size={22} /> nidhi</div>
            <div className={styles.rLine}><span>Monthly SIP</span><span>₹10,000</span></div>
            <div className={styles.rLine}><span>Years</span><span>10</span></div>
            <div className={styles.rLine}><span>Return</span><span>12%</span></div>
            <div className={styles.rRule} />
            <div className={`${styles.rLine} ${styles.rTotal}`}><span>Value</span><span>₹23,23,391</span></div>
            <div className={styles.rFoot}>you put in ₹12,00,000</div>
          </div>
        </section>

        <HomeTools />
      </main>

      <footer className={styles.foot}>
        <div className={styles.wrap}>
          <span className={styles.brandSm}><LogoMark size={20} /> Nidhi</span>
          <span>Estimates to help you plan, not financial or tax advice. Rules change, so check before you act.</span>
          <a href={ANDROID_APP}>Android app</a>
          <Link href="/privacy">App privacy policy</Link>
        </div>
      </footer>
    </div>
  );
}
