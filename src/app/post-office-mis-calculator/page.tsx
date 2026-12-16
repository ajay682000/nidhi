import type { Metadata } from "next";
import { Alfa_Slab_One, Courier_Prime, Karla } from "next/font/google";
import MisCalculator from "@/components/mis/MisCalculator";
import Mis3D from "@/components/mis3d/Mis3D";

const alfa = Alfa_Slab_One({ variable: "--font-alfa", subsets: ["latin"], weight: "400" });
const courier = Courier_Prime({ variable: "--font-courier", subsets: ["latin"], weight: ["400", "700"] });
const karla = Karla({ variable: "--font-karla", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Post Office MIS calculator",
  description: "Monthly income from the Post Office Monthly Income Scheme, the tax on it, reinvesting in an RD, and the cost of closing early.",
};

export default function MisCalculatorPage() {
  return (
    <main className={`${alfa.variable} ${courier.variable} ${karla.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Mis3D /></div>
      <MisCalculator />
    </main>
  );
}
