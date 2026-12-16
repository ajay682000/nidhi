import type { Metadata } from "next";
import Link from "next/link";
import { BackBrand } from "@/components/brand/Logo";
import PpfCalculator from "@/components/ppf/PpfCalculator";

export const metadata: Metadata = {
  title: "PPF calculator",
  description: "Work out the maturity value of a Public Provident Fund account, with dates, extensions and extra deposits.",
};

export default function PpfCalculatorPage() {
  return (
    <main className="flex flex-1 flex-col">
      <nav className="mx-auto w-full max-w-[1240px] px-5 pt-4 text-sm">
        <Link href="/" className="text-accent hover:underline"><BackBrand /></Link>
      </nav>
      <PpfCalculator />
    </main>
  );
}
