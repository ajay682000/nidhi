import type { Metadata } from "next";
import { Figtree, Gabarito } from "next/font/google";
import BudgetCalculator from "@/components/budget/BudgetCalculator";
import Budget3D from "@/components/budget3d/Budget3D";

const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Budget & savings calculator",
  description: "Split your monthly income into needs, wants and savings, and see what the savings grow to.",
};

export default function BudgetPage() {
  return (
    <main className={`${gabarito.variable} ${figtree.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Budget3D /></div>
      <BudgetCalculator />
    </main>
  );
}
