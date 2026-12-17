import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import NoticeCalculator from "@/components/notice/NoticeCalculator";
import Notice3D from "@/components/notice3d/Notice3D";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Notice period calculator",
  description: "Find your last working day from your resignation date, and what leave or a notice buyout would change.",
};

export default function NoticePeriodPage() {
  return (
    <main className={`${sora.variable} ${jakarta.variable} flex flex-1 flex-col`}>
      {/* The 3D theme gets its own UI; Minimal and Modern share the calculator below. */}
      <div className="nd-3d-only flex flex-1 flex-col"><Notice3D /></div>
      <NoticeCalculator />
    </main>
  );
}
