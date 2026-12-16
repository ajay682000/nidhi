import type { Metadata } from "next";
import { Fredoka, Quicksand } from "next/font/google";
import SsyCalculator from "@/components/ssy/SsyCalculator";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"] });
const quicksand = Quicksand({ variable: "--font-quicksand", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sukanya Samriddhi calculator",
  description: "See what a Sukanya Samriddhi Yojana account grows to by maturity, year by year, at the current 8.2% rate.",
};

export default function SsyCalculatorPage() {
  return (
    <main className={`${fredoka.variable} ${quicksand.variable} flex flex-1 flex-col`}>
      <SsyCalculator />
    </main>
  );
}
