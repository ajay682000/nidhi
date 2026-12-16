import type { Metadata } from "next";
import { DM_Serif_Display, Public_Sans } from "next/font/google";
import TaxCalculator from "@/components/tax/TaxCalculator";
import Tax3D from "@/components/tax3d/Tax3D";

const dmSerif = DM_Serif_Display({ variable: "--font-dmserif", subsets: ["latin"], weight: "400" });
const publicSans = Public_Sans({ variable: "--font-publicsans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Income tax calculator",
  description: "Compare income tax under India's new and old regimes for FY 2026-27, with a slab-by-slab breakdown.",
};

export default function IncomeTaxPage() {
  return (
    <main className={`${dmSerif.variable} ${publicSans.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Tax3D /></div>
      <TaxCalculator />
    </main>
  );
}
