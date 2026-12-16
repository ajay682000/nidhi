import type { Metadata } from "next";
import { Sora } from "next/font/google";
import SipCalculator from "@/components/sip/SipCalculator";
import Sip3D from "@/components/sip3d/Sip3D";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SIP calculator",
  description: "Estimate what a monthly mutual fund SIP grows to, with yearly step-up, a starting lump sum and inflation.",
};

export default function SipCalculatorPage() {
  return (
    <main className={`${sora.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Sip3D /></div>
      <SipCalculator />
    </main>
  );
}
