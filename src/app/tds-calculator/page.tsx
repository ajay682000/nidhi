import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import TdsCalculator from "@/components/tds/TdsCalculator";
import Tds3D from "@/components/tds3d/Tds3D";

const barlowC = Barlow_Condensed({ variable: "--font-barlow-c", subsets: ["latin"], weight: ["600", "700"] });
const barlow = Barlow({ variable: "--font-barlow", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "TDS calculator",
  description: "TDS on interest, rent, professional fees, commission, contracts, winnings and property, at FY 2026-27 rates and limits.",
};

export default function TdsPage() {
  return (
    <main className={`${barlowC.variable} ${barlow.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Tds3D /></div>
      <TdsCalculator />
    </main>
  );
}
