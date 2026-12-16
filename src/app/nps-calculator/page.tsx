import type { Metadata } from "next";
import { Playfair_Display, Work_Sans } from "next/font/google";
import NpsCalculator from "@/components/nps/NpsCalculator";
import Nps3D from "@/components/nps3d/Nps3D";

const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], style: ["normal", "italic"] });
const work = Work_Sans({ variable: "--font-work", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "NPS calculator",
  description: "Project your NPS corpus at 60 and split it between a lump sum and a monthly pension, under the new 80% exit rule.",
};

export default function NpsCalculatorPage() {
  return (
    <main className={`${playfair.variable} ${work.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Nps3D /></div>
      <NpsCalculator />
    </main>
  );
}
