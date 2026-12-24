# Nidhi

**Money calculators for India.** Clear, honest calculators for deposits, loans, investments, tax and salary. Every result shows its working, and follows the latest Indian rules.

- 23 calculators, each on its own page with its own look
- Runs entirely in your browser. Nothing is sent to a server, and your inputs are saved only in your own browser (`localStorage`).
- Light and dark mode, and works on phones
- No accounts, no ads, no tracking
- Also an [Android app](https://github.com/ajay682000/nidhi-mobile/releases/latest), which works offline ([source](https://github.com/ajay682000/nidhi-mobile))

> **Not financial advice.** Results are estimates to help you plan. Interest rates and tax rules change often, so check with the bank, post office, EPFO, PFRDA or a tax professional before you act.

## Calculators

| Topic | Calculator | Route | What it does |
| --- | --- | --- | --- |
| Savings | PPF | `/ppf-calculator` | Public Provident Fund maturity, with opening and maturity dates, 5-year extensions and extra deposits |
| | Fixed deposit | `/fd-calculator` | Maturity value or regular payouts, quarterly compounding, senior citizen rates and TDS |
| | Recurring deposit | `/rd-calculator` | Monthly RD value with quarterly compounding and a year-by-year breakdown |
| | Sukanya Samriddhi | `/sukanya-samriddhi-calculator` | SSY maturity at 21 years, the education withdrawal at 18, and a 21-year table |
| | Post Office MIS | `/post-office-mis-calculator` | Monthly income, tax on it, reinvesting in an RD, and the cost of closing early |
| | NSC | `/nsc-calculator` | National Savings Certificate growth over 5 years, and what you keep after tax in each regime |
| Investing & retirement | SIP | `/sip-calculator` | Mutual fund SIP with yearly step-up, a lump sum and the value in today's money |
| | Provident fund | `/pf-calculator` | EPF balance at retirement, the monthly EPF and EPS split, and EPS pension |
| | NPS | `/nps-calculator` | NPS corpus at exit, split between a lump sum and a monthly pension |
| | CAGR | `/cagr-calculator` | Growth rate from start and end values, or the final value or time to reach a target |
| Planning | Budget & savings | `/budget-calculator` | Monthly needs, wants and savings against a target split, with an emergency fund, a savings goal and year-by-year growth |
| | Inflation | `/inflation-calculator` | What today's prices will cost in the future, and what a future sum is worth in today's money |
| | Simple & compound interest | `/simple-compound-interest-calculator` | Interest on a lump sum, simple or compounded yearly to daily, and how much more compounding earns |
| | Rent vs buy | `/rent-vs-buy-calculator` | Buying a home with a loan against renting and investing the difference, and when buying pulls ahead |
| Loans | Loan EMI | `/emi-calculator` | EMI, total interest and a repayment schedule, plus the real cost of No Cost EMI offers |
| Tax | Income tax | `/income-tax-calculator` | FY 2026-27 tax in the new and old regimes, side by side, slab by slab |
| | HRA exemption | `/hra-calculator` | How much house rent allowance is tax-free, and which rule limits it |
| | GST | `/gst-calculator` | Add or remove GST, with the CGST, SGST and IGST split |
| | TDS | `/tds-calculator` | Tax deducted at source on interest, rent, fees, commission, winnings and property, with limits, PAN and Form 15G/15H |
| Salary & job | In-hand salary | `/in-hand-salary-calculator` | Monthly take-home from a CTC, after PF, gratuity, professional tax and income tax, in both regimes |
| | Salary hike | `/salary-hike-calculator` | New salary from a hike %, or the hike % from a new salary, with the real hike after inflation |
| | Notice period | `/notice-period-calculator` | Last working day from the date you resign, with leave against notice and the cost of a buyout |
| | Gratuity | `/gratuity-calculator` | Gratuity under the new labour codes, eligibility, the 50% wage rule and the tax-free part |

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Turbopack) with React 19 and TypeScript
- CSS Modules for each calculator's theme, plus Tailwind CSS 4 for the base styles
- Fonts from Google Fonts through `next/font`
- No backend, no database and no runtime dependencies beyond Next.js and React

## Getting started

You need [Node.js](https://nodejs.org) **20.9 or later**.

```bash
git clone https://github.com/ajay682000/nidhi.git
cd nidhi
npm install
npm run dev
```

Then open http://localhost:3000.

Other commands:

```bash
npm run build      # production build
npm start          # serve the production build
npm run lint       # ESLint
npx tsc --noEmit   # type-check
```

## Project structure

```
src/
  app/
    layout.tsx                 site title, fonts and metadata
    page.tsx                   home page
    icon.svg                   favicon (the Nidhi logo)
    <name>-calculator/page.tsx one route per calculator: its fonts and page metadata
  components/
    brand/Logo.tsx             the logo and the "← Nidhi" back link
    home/                      home page search, filters and cards
    <name>/                    each calculator's component and its .module.css theme
  lib/
    tools.ts                   the list of calculators shown on the home page
    <name>.ts                  calculation logic for each calculator
```

The maths lives in `src/lib/*.ts` as plain TypeScript with no React, so it's easy to read, check and reuse. Shared formatters (`inr`, `short`, `fmtDate` and so on) are in `src/lib/ppf.ts`.

## Adding a calculator

1. **Logic:** add `src/lib/<name>.ts` that exports the input type, defaults, and a `calc…()` function that returns everything the page shows.
2. **Page:** add `src/components/<name>/<Name>Calculator.tsx` (a client component) and `<name>.module.css` with its own theme. Follow an existing calculator for the patterns:
   - Restore inputs from `localStorage` in a mount effect and save them when they change.
   - For anything that depends on today's date, render a fixed fallback date on the server and swap in the real date after hydration, to avoid hydration mismatches.
   - Define the theme's colours as CSS variables on `.root`, with a `prefers-color-scheme: dark` override.
   - Put `<BackBrand />` in the header's back link.
3. **Route:** add `src/app/<name>-calculator/page.tsx` that loads the fonts and sets `metadata`.
4. **Home page:** add an entry to `TOOLS` in `src/lib/tools.ts` with its topic and tile colours.

A few things to watch:

- **CSS Modules need a class in every selector.** A bare `mark { }` or `legend { }` fails the build, so scope it, for example `.root mark`.
- **Phone gutters:** don't use `padding: 28px 0` on an element that also has the `.wrap` class, because it removes the side padding. Use `padding-top` and `padding-bottom` instead.
- **React Compiler lint:** don't reassign a `let` inside a `.map()` callback during render. Use a `for` loop.

## Contributing

Contributions are welcome, especially:

- **Rate and rule updates.** Small-savings rates change every quarter, and tax slabs every budget. Please link an official source (a Finance Ministry or PIB notification, India Post, EPFO, PFRDA or the Income Tax Department) in your pull request.
- **Bug reports** with the inputs you used, the result you got and the result you expected.
- **New calculators** that fit the "money maths for India" theme.

Before opening a pull request:

1. Run `npm run lint` and `npx tsc --noEmit`.
2. Check the page in light and dark mode, and at phone width (about 375px) with no sideways scrolling.
3. Check the numbers against a known example, such as a figure from the official scheme page.

## Rates and rules used

Defaults reflect the rules as of December 2026. Each calculator lets you change the rate.

| Scheme | Default |
| --- | --- |
| PPF | 7.1% |
| Sukanya Samriddhi | 8.2% |
| NSC | 7.7% |
| Post Office MIS | 7.4% |
| EPF | 8.25% (FY 2025-26), wage ceiling ₹25,000 or ₹15,000 (switchable) |
| NPS exit | up to 80% lump sum for non-government subscribers, 60% for government |
| Income tax | FY 2026-27 slabs, new and old regimes |
| Gratuity | Code on Social Security, 2020 (in force from 21 November 2025) |

## License

[MIT](LICENSE). You're free to use, change and share the code, including commercially, as long as you keep the copyright and license notice.
