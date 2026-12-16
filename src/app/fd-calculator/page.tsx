import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import FdCalculator from "@/components/fd/FdCalculator";
import Fd3D from "@/components/fd3d/Fd3D";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FD calculator",
  description: "Work out what a fixed deposit pays: maturity value, payouts, after-tax interest and a year-by-year table.",
};

// The 3D theme has its own FD experience; Minimal and Modern share the calculator below it.
// Both are rendered and the theme on <html> decides which shows, so there is no flash.
export default function FdCalculatorPage() {
  return (
    <main className={`${fraunces.variable} flex flex-1 flex-col`}>
      <div className="nd-3d-only flex flex-1 flex-col"><Fd3D /></div>
      <FdCalculator />
    </main>
  );
}
