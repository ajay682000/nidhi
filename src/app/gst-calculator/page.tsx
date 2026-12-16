import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import GstCalculator from "@/components/gst/GstCalculator";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plexmono", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "GST calculator",
  description: "Add GST to a price or remove it from an inclusive price, with the CGST, SGST and IGST split.",
};

export default function GstCalculatorPage() {
  return (
    <main className={`${archivo.variable} ${plexMono.variable} flex flex-1 flex-col`}>
      <GstCalculator />
    </main>
  );
}
