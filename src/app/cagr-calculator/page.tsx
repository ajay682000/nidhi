import type { Metadata } from "next";
import { Chivo, JetBrains_Mono } from "next/font/google";
import CagrCalculator from "@/components/cagr/CagrCalculator";
import Cagr3D from "@/components/cagr3d/Cagr3D";

const chivo = Chivo({ variable: "--font-chivo", subsets: ["latin"] });
const jbmono = JetBrains_Mono({ variable: "--font-jbmono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CAGR calculator",
  description: "Find the compound annual growth rate of an investment, or work out the final value or the time to reach a target.",
};

export default function CagrCalculatorPage() {
  return (
    <main className={`${chivo.variable} ${jbmono.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Cagr3D /></div>
      <CagrCalculator />
    </main>
  );
}
