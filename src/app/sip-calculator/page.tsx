import type { Metadata } from "next";
import { Sora } from "next/font/google";
import SipCalculator from "@/components/sip/SipCalculator";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SIP calculator",
  description: "Estimate what a monthly mutual fund SIP grows to, with yearly step-up, a starting lump sum and inflation.",
};

export default function SipCalculatorPage() {
  return (
    <main className={`${sora.variable} flex flex-1 flex-col`}>
      <SipCalculator />
    </main>
  );
}
