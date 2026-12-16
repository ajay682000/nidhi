import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import RdCalculator from "@/components/rd/RdCalculator";

const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"] });
const dmSans = DM_Sans({ variable: "--font-dmsans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "RD calculator",
  description: "See what a recurring deposit grows to with quarterly compounding, month by month and year by year.",
};

export default function RdCalculatorPage() {
  return (
    <main className={`${grotesk.variable} ${dmSans.variable} flex flex-1 flex-col`}>
      <RdCalculator />
    </main>
  );
}
