import type { Metadata } from "next";
import { Nunito, Young_Serif } from "next/font/google";
import HraCalculator from "@/components/hra/HraCalculator";

const youngSerif = Young_Serif({ variable: "--font-youngserif", subsets: ["latin"], weight: "400" });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "HRA calculator",
  description: "Work out how much of your house rent allowance is tax-free under the FY 2026-27 rules.",
};

export default function HraCalculatorPage() {
  return (
    <main className={`${youngSerif.variable} ${nunito.variable} flex flex-1 flex-col`}>
      <HraCalculator />
    </main>
  );
}
