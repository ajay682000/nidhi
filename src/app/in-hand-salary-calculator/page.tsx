import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import InHandCalculator from "@/components/inhand/InHandCalculator";
import InHand3D from "@/components/inhand3d/InHand3D";

const spaceGrotesk = Space_Grotesk({ variable: "--font-spacegrotesk", subsets: ["latin"] });
const dmSans = DM_Sans({ variable: "--font-dmsans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "In-hand salary calculator",
  description: "Turn your CTC into your monthly take-home pay after PF, professional tax and FY 2026-27 income tax.",
};

export default function InHandSalaryPage() {
  return (
    <main className={`${spaceGrotesk.variable} ${dmSans.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><InHand3D /></div>
      <InHandCalculator />
    </main>
  );
}
