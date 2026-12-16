import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import FdCalculator from "@/components/fd/FdCalculator";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FD calculator",
  description: "Work out what a fixed deposit pays: maturity value, payouts, after-tax interest and a year-by-year table.",
};

export default function FdCalculatorPage() {
  return (
    <main className={`${fraunces.variable} flex flex-1 flex-col`}>
      <FdCalculator />
    </main>
  );
}
