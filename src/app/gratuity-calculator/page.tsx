import type { Metadata } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import GratuityCalculator from "@/components/gratuity/GratuityCalculator";

const instrument = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Gratuity calculator",
  description: "Work out your gratuity under the new labour codes, with eligibility, the 50% wage rule and the tax-free part.",
};

export default function GratuityCalculatorPage() {
  return (
    <main className={`${instrument.variable} ${jakarta.variable} flex flex-1 flex-col`}>
      <GratuityCalculator />
    </main>
  );
}
