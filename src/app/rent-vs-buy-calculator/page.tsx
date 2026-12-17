import type { Metadata } from "next";
import { Josefin_Sans, Mulish } from "next/font/google";
import RentBuyCalculator from "@/components/rentbuy/RentBuyCalculator";
import RentBuy3D from "@/components/rentbuy3d/RentBuy3D";

const josefin = Josefin_Sans({ variable: "--font-josefin", subsets: ["latin"] });
const mulish = Mulish({ variable: "--font-mulish", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Rent vs buy calculator",
  description: "Buy a home with a loan, or rent and invest the difference? Compare your net worth year by year.",
};

export default function RentVsBuyPage() {
  return (
    <main className={`${josefin.variable} ${mulish.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><RentBuy3D /></div>
      <RentBuyCalculator />
    </main>
  );
}
