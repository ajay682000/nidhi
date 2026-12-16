import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import EmiCalculator from "@/components/emi/EmiCalculator";
import Emi3D from "@/components/emi3d/Emi3D";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EMI calculator",
  description: "Work out your loan EMI, total interest and repayment schedule, and see what prepaying saves.",
};

export default function EmiCalculatorPage() {
  return (
    <main className={`${outfit.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Emi3D /></div>
      <EmiCalculator />
    </main>
  );
}
