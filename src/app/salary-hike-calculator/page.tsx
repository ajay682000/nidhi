import type { Metadata } from "next";
import { Bricolage_Grotesque, Manrope } from "next/font/google";
import SalaryHikeCalculator from "@/components/salary/SalaryHikeCalculator";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Salary hike calculator",
  description: "Work out your new salary from a hike percentage, or the hike percentage from a new salary.",
};

export default function SalaryHikePage() {
  return (
    <main className={`${bricolage.variable} ${manrope.variable} flex flex-1 flex-col`}>
      <SalaryHikeCalculator />
    </main>
  );
}
