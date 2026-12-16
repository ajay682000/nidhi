import type { Metadata } from "next";
import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import PpfCalculator from "@/components/ppf/PpfCalculator";
import Ppf3D from "@/components/ppf3d/Ppf3D";

export const metadata: Metadata = {
  title: "PPF calculator",
  description: "Work out the maturity value of a Public Provident Fund account, with dates, extensions and extra deposits.",
};

// The 3D theme has its own PPF experience; Minimal and Modern share the calculator below it.
// Both are rendered and the theme on <html> decides which shows, so there is no flash.
export default function PpfCalculatorPage() {
  return (
    <main className="flex flex-1 flex-col">
      <nav className="mx-auto w-full max-w-[1240px] px-5 pt-4 text-sm">
        <Link href="/" className="text-accent hover:underline"><BackBrand /></Link>
      </nav>
      <div className="nd-3d-only flex flex-1 flex-col"><Ppf3D /></div>
      <PpfCalculator />
    </main>
  );
}
