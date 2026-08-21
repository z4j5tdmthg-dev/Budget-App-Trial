# Budget

A personal budgeting app for irregular, tip-based income. One number for
what's safe to spend, plus a status check on whether bills are covered — no
dashboards to parse.

Built as an installable PWA ("Add to Home Screen") instead of a native app,
so there's no App Store fee or review, and it stays free to run.

## How it works

- **Log Income** — tap the button on Home, enter one number. The app splits
  it: bills first (up to whatever's still needed to fund this month's bills),
  then whatever's left over is divided between the Fund and Savings accounts
  by a percentage you set in Settings.
- **Home** shows "Safe to Spend" (your Fund account balance) and a bills
  status line — on track, or which specific bills are short and the combined
  dollar gap.
- **Insights** (separate tab) shows a pie chart and per-category totals of
  Fund-account spending, pulled from bank transactions and auto-tagged by
  merchant. Set an optional monthly cap per category; if a category goes over
  its cap two months running, the app suggests raising the cap to match
  actual spending.
- **Settings** holds your bill list + due dates, the Fund/Savings split, and
  bank connections (Fund, Bills, Savings accounts via Plaid).

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript, Tailwind CSS
- SQLite + [Prisma](https://prisma.io) — zero-config for a single-user app;
  swap `DATABASE_URL` for a Postgres connection string to move off SQLite
  later without touching the schema
- [Plaid](https://plaid.com) for bank balances, transaction sync, and
  merchant data
- [Recharts](https://recharts.org) for the Insights pie chart

## Getting started

```bash
npm install
npm run db:migrate   # applies the Prisma schema to a local SQLite db
npm run db:seed       # creates the Fund/Bills/Savings accounts + default split
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLite file path. Defaults to `file:./dev.db`. |
| `PLAID_CLIENT_ID` / `PLAID_SECRET` | From your [Plaid dashboard](https://dashboard.plaid.com). Leave blank to run without a live bank connection. |
| `PLAID_ENV` | `sandbox` (default), `development`, or `production`. |

### Trying it without a Plaid account

Plaid's app-store-free bank sync needs real API keys, which this environment
doesn't have. Leave `PLAID_CLIENT_ID`/`PLAID_SECRET` unset and the app runs
in **mock mode**: `/api/plaid/*` routes return a clear "not configured"
error instead of failing oddly, and there's a **"Load demo data"** button
on the Settings screen (dev-only) that seeds sample bills and two months of
categorized transactions — enough to see the Home, Insights, and nudge logic
working end to end.

To connect a real Plaid **sandbox** account: create a free Plaid account,
put the sandbox client ID/secret in `.env`, restart the dev server, and use
"Connect" next to each of Fund/Bills/Savings in Settings (sandbox login:
username `user_good`, password `pass_good`).

## Data model

Three fixed `Account` rows (Fund/Bills/Savings) map to whichever real bank
account you link via Plaid. `Bill` rows hold fixed monthly bills + due days.
Each `IncomeLog` entry records how one "Log Income" tap was split. Bill
funding for the current month is tracked as a running total of income
logged toward Bills this cycle, independent of the account's real synced
balance — so the app's own ledger (not a bank balance that could include
unrelated money) drives whether bills are "on track." See
`prisma/schema.prisma` and `src/lib/split.ts` / `src/lib/bills.ts` for the
core logic.

## Open items from the product spec

- Exact Fund vs. Savings split defaults to 60/40 — adjustable per-user in
  Settings, no single "right" number decided yet.
- Bill list + due dates are empty until you add them in Settings.
- Visual design is a functional first pass (system font, a single accent
  color) — pending real design direction.
