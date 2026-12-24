// The calculators listed on the home page.
// bg/fg match the main colours of each calculator's own page theme.

export type Cat = "save" | "invest" | "plan" | "loan" | "tax" | "job";

export type Tool = { href: string; title: string; code: string; cat: Cat; bg: string; fg: string; blurb: string };

export const CATS: { id: Cat; label: string; line: string }[] = [
  { id: "save", label: "Savings", line: "Safe, fixed-return deposits" },
  { id: "invest", label: "Investing & retirement", line: "Long-term wealth and pension" },
  { id: "plan", label: "Planning", line: "Budgets, inflation, interest and the big rent-or-buy question" },
  { id: "loan", label: "Loans", line: "What borrowing really costs" },
  { id: "tax", label: "Tax", line: "What you owe and what you can save" },
  { id: "job", label: "Salary & job", line: "Take-home, pay rises, notice and leaving well" },
];

export const TOOLS: Tool[] = [
  { href: "/ppf-calculator", title: "PPF", code: "PPF", cat: "save", bg: "#0b5d63", fg: "#ffffff",
    blurb: "What a Public Provident Fund account grows to, with maturity dates, extensions and extra deposits." },
  { href: "/fd-calculator", title: "Fixed deposit", code: "FD", cat: "save", bg: "#8a2337", fg: "#f3c969",
    blurb: "Maturity value or regular payouts, with quarterly compounding, senior citizen rates and TDS." },
  { href: "/rd-calculator", title: "Recurring deposit", code: "RD", cat: "save", bg: "#4338ca", fg: "#ffffff",
    blurb: "What a monthly recurring deposit adds up to, with a year-by-year breakdown." },
  { href: "/sukanya-samriddhi-calculator", title: "Sukanya Samriddhi", code: "SSY", cat: "save", bg: "#e8564f", fg: "#fff7f1",
    blurb: "What your daughter's SSY account grows to at 21, with the 18th-birthday education withdrawal and a year-by-year table." },
  { href: "/post-office-mis-calculator", title: "Post Office MIS", code: "MIS", cat: "save", bg: "#c8102e", fg: "#fffaf0",
    blurb: "Monthly income from a Post Office MIS deposit, the tax on it, reinvesting in an RD, and the cost of closing early." },
  { href: "/nsc-calculator", title: "NSC", code: "NSC", cat: "save", bg: "#5b2a6e", fg: "#d9b45a",
    blurb: "What a National Savings Certificate grows to in 5 years, and what you keep after tax in the old and new regimes." },
  { href: "/sip-calculator", title: "SIP", code: "SIP", cat: "invest", bg: "#0c2a4d", fg: "#7dd3fc",
    blurb: "What a monthly mutual fund SIP could grow to, with yearly step-up and the value in today's money." },
  { href: "/pf-calculator", title: "Provident fund", code: "PF", cat: "invest", bg: "#4d5b23", fg: "#f0c23b",
    blurb: "Your EPF balance at retirement, the monthly EPF and EPS split, and your likely pension." },
  { href: "/nps-calculator", title: "NPS", code: "NPS", cat: "invest", bg: "#2a1a12", fg: "#f6a25e",
    blurb: "Your NPS corpus at 60, split between a lump sum and a monthly pension under the 80% rule." },
  { href: "/cagr-calculator", title: "CAGR", code: "CAGR", cat: "invest", bg: "#0a0e0b", fg: "#3ddc84",
    blurb: "The yearly growth rate of any investment, or the final value or time to reach a target, against FD and inflation." },
  { href: "/budget-calculator", title: "Budget & savings", code: "B&S", cat: "plan", bg: "#3b3054", fg: "#a7f3d0",
    blurb: "Split your income into needs, wants and savings, check it against 50/30/20, and see when you'll reach your goal." },
  { href: "/inflation-calculator", title: "Inflation", code: "↑₹", cat: "plan", bg: "#7c2d12", fg: "#fdba74",
    blurb: "What today's prices will cost in the years ahead, and what future money is worth in today's rupees." },
  { href: "/simple-compound-interest-calculator", title: "Simple & compound interest", code: "SI/CI", cat: "plan", bg: "#831843", fg: "#fbcfe8",
    blurb: "Interest on a lump sum, simple or compounded yearly to daily, and how much more compounding earns." },
  { href: "/rent-vs-buy-calculator", title: "Rent vs buy", code: "R/B", cat: "plan", bg: "#1d4ed8", fg: "#fde047",
    blurb: "Buy a home with a loan, or rent it and invest the difference: which leaves you richer, and when buying pulls ahead." },
  { href: "/emi-calculator", title: "Loan EMI", code: "EMI", cat: "loan", bg: "#047857", fg: "#ffffff",
    blurb: "Monthly EMI, total interest and a repayment schedule, plus the real cost of No Cost EMI offers." },
  { href: "/income-tax-calculator", title: "Income tax", code: "Tax", cat: "tax", bg: "#1e293b", fg: "#facc15",
    blurb: "FY 2026-27 tax under the new and old regimes side by side, with a slab-by-slab breakdown." },
  { href: "/hra-calculator", title: "HRA exemption", code: "HRA", cat: "tax", bg: "#b4532a", fg: "#fff6ef",
    blurb: "How much of your house rent allowance is tax-free, which rule limits it, and the tax it saves." },
  { href: "/gst-calculator", title: "GST", code: "GST", cat: "tax", bg: "#6d28d9", fg: "#d9f99d",
    blurb: "Add GST to a price or take it out, with the CGST, SGST and IGST split." },
  { href: "/tds-calculator", title: "TDS", code: "TDS", cat: "tax", bg: "#ca8a04", fg: "#1c1917",
    blurb: "Tax deducted at source on interest, rent, fees, commission, winnings and property, with limits, PAN and Form 15G/15H." },
  { href: "/in-hand-salary-calculator", title: "In-hand salary", code: "₹/mo", cat: "job", bg: "#14532d", fg: "#fde047",
    blurb: "Your monthly take-home from a CTC, after PF, gratuity, professional tax and income tax, in both regimes." },
  { href: "/salary-hike-calculator", title: "Salary hike", code: "+%", cat: "job", bg: "#1c1917", fg: "#fb923c",
    blurb: "Your new salary from a hike %, or the hike % from a new salary, with the real hike after inflation." },
  { href: "/notice-period-calculator", title: "Notice period", code: "LWD", cat: "job", bg: "#164e63", fg: "#fef08a",
    blurb: "Your last working day from the date you resign, with leave against notice and the cost of a buyout." },
  { href: "/gratuity-calculator", title: "Gratuity", code: "15/26", cat: "job", bg: "#26201f", fg: "#f9a8c4",
    blurb: "Your gratuity under the new labour codes, with eligibility, the 50% wage rule and the tax-free part." },
];

