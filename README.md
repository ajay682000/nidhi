# Nidhi

Money calculators for India.

Small tools and side projects, built with Next.js (App Router, TypeScript, Tailwind).

## Tools

- **PPF calculator** (`/ppf-calculator`): maturity value of a Public Provident Fund account, with optional opening and maturity dates, 5-year extensions and one-time extra deposits.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Where things live

- `src/app/page.tsx`: home page listing the tools
- `src/app/ppf-calculator/page.tsx`: PPF calculator route
- `src/components/ppf/`: the calculator component and its styles
- `src/lib/ppf.ts`: PPF calculation logic (no React, easy to test)
