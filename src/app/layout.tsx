import type { Metadata } from "next";
import { Inter, Libre_Caslon_Text } from "next/font/google";
import ThemeFrame from "@/components/theme/ThemeFrame";
import { DEFAULT_THEME, THEME_SCRIPT } from "@/lib/theme-script";
import "./globals.css";
import "./modern.css";
import "./three-d.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const caslon = Libre_Caslon_Text({ variable: "--font-caslon", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "Nidhi · Money calculators for India", template: "%s · Nidhi" },
  description: "Clear, honest calculators for Indian deposits, loans, investments, tax and salary.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme={DEFAULT_THEME} suppressHydrationWarning
      className={`${inter.variable} ${caslon.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeFrame>{children}</ThemeFrame>
      </body>
    </html>
  );
}
