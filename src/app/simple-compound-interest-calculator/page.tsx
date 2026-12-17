import type { Metadata } from "next";
import { Rubik, Urbanist } from "next/font/google";
import InterestCalculator from "@/components/interest/InterestCalculator";
import Interest3D from "@/components/interest3d/Interest3D";

const urbanist = Urbanist({ variable: "--font-urbanist", subsets: ["latin"] });
const rubik = Rubik({ variable: "--font-rubik", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Simple and compound interest calculator",
  description: "Interest on a lump sum, simple and compounded yearly, quarterly, monthly or daily, side by side.",
};

export default function InterestPage() {
  return (
    <main className={`${urbanist.variable} ${rubik.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Interest3D /></div>
      <InterestCalculator />
    </main>
  );
}
