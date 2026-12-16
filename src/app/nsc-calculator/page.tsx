import type { Metadata } from "next";
import { Cinzel, Cormorant_Garamond } from "next/font/google";
import NscCalculator from "@/components/nsc/NscCalculator";
import Nsc3D from "@/components/nsc3d/Nsc3D";

const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "NSC calculator",
  description: "What a National Savings Certificate grows to in 5 years at 7.7%, year by year, and what you keep after tax in each regime.",
};

export default function NscCalculatorPage() {
  return (
    <main className={`${cinzel.variable} ${cormorant.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Nsc3D /></div>
      <NscCalculator />
    </main>
  );
}
