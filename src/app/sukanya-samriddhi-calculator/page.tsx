import type { Metadata } from "next";
import { Fredoka, Quicksand } from "next/font/google";
import SsyCalculator from "@/components/ssy/SsyCalculator";
import Ssy3D from "@/components/ssy3d/Ssy3D";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"] });
const quicksand = Quicksand({ variable: "--font-quicksand", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Sukanya Samriddhi calculator",
  description: "See what a Sukanya Samriddhi Yojana account grows to by maturity, year by year, at the current 8.2% rate.",
};

export default function SsyCalculatorPage() {
  return (
    <main className={`${fredoka.variable} ${quicksand.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Ssy3D /></div>
      <SsyCalculator />
    </main>
  );
}
