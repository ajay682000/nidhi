import type { Metadata } from "next";
import { Bitter, Lexend } from "next/font/google";
import PfCalculator from "@/components/pf/PfCalculator";
import Pf3D from "@/components/pf3d/Pf3D";

const bitter = Bitter({ variable: "--font-bitter", subsets: ["latin"] });
const lexend = Lexend({ variable: "--font-lexend", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PF calculator",
  description: "Project your EPF balance at retirement, see how each month's contribution is split, and estimate your EPS pension.",
};

export default function PfCalculatorPage() {
  return (
    <main className={`${bitter.variable} ${lexend.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Pf3D /></div>
      <PfCalculator />
    </main>
  );
}
