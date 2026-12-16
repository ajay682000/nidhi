import type { Metadata } from "next";
import { Inter, Libre_Caslon_Text } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const caslon = Libre_Caslon_Text({ variable: "--font-caslon", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "Nidhi · Money calculators for India", template: "%s · Nidhi" },
  description: "Clear, honest calculators for Indian deposits, loans, investments, tax and salary.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${caslon.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
