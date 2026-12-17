import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import InflationCalculator from "@/components/inflation/InflationCalculator";
import Inflation3D from "@/components/inflation3d/Inflation3D";

const lora = Lora({ variable: "--font-lora", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Inflation calculator",
  description: "What today's prices will cost in the future, and what a future sum is worth in today's money.",
};

export default function InflationPage() {
  return (
    <main className={`${lora.variable} ${inter.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Inflation3D /></div>
      <InflationCalculator />
    </main>
  );
}
