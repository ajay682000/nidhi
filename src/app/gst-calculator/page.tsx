import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import GstCalculator from "@/components/gst/GstCalculator";
import Gst3D from "@/components/gst3d/Gst3D";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plexmono", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "GST calculator",
  description: "Add GST to a price or remove it from an inclusive price, with the CGST, SGST and IGST split.",
};

export default function GstCalculatorPage() {
  return (
    <main className={`${archivo.variable} ${plexMono.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Gst3D /></div>
      <GstCalculator />
    </main>
  );
}
