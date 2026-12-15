# Shopify Daily Ops Bot

Automated daily operations reporting for Shopify stores — **sales summary, low-stock alerts, and refund notifications** delivered to the console, a clean HTML/Markdown report, and Slack, every morning, on autopilot.

Built as a production-minded automation, not a fragile zap: it has **retry with exponential backoff, idempotent alerting, structured logging, and a swappable data source** so it keeps running when your store scales.

> **The problem it kills:** most store owners start the day by clicking through the Shopify admin, exporting a CSV, eyeballing inventory, and scanning for refunds — 30–60 minutes of manual work, every day. This bot does it in seconds and only pings you when something needs attention.

---

## What it does

| Job | Output |
| --- | --- |
| **Sales summary** | Revenue (paid only), order count, units sold, average order value, top products by revenue |
| **Low-stock alerts** | Every variant at/below your threshold, out-of-stock first, with SKUs |
| **Refund monitor** | Refunds in the window with amount + reason, so quality/fulfilment issues surface early |

Delivered to any combination of **console**, **HTML + Markdown report file**, and **Slack**.

### Sample output

```
📊  DAILY OPS REPORT — Demo Store (mock)
    Dec 14, 2026 → Dec 15, 2026

💰  Sales
    Revenue (paid): $507.00
    Orders: 12 (11 paid)
    Units sold: 27
    Avg order value: $46.09
    Top products:
      • Classic Tee — M — 7 units, $168.00
      • Cold Brew Concentrate 250ml — 10 units, $155.00

📦  Low stock (≤ 5)
    • Cold Brew Concentrate 250ml (CB-250) — OUT OF STOCK
    • Canvas Tote — Black (TOTE-BLK) — 2 left

↩️   Refunds
    2 refunds, $30.00 total
    • #1008 — $12.00 (Customer changed mind)
```

A styled HTML version is in [`reports/sample-daily-report.html`](reports/sample-daily-report.html).

---

## Run it (zero setup)

The demo runs against realistic mock data — no Shopify account or credentials needed:

```bash
npm install
npm run demo        # prints the report + writes reports/daily-report-<date>.html|md
npm test            # 16 tests covering the business logic, retries, and idempotency
```

## Connect a real store

1. In Shopify admin → **Settings → Apps → Develop apps**, create a custom app with `read_orders`, `read_products`, `read_inventory` scopes.
2. `cp .env.example .env` and fill in `SHOPIFY_STORE_DOMAIN` + `SHOPIFY_ADMIN_TOKEN`.
3. Run against the live store:

```bash
npm start -- --source=shopify --notify=report,slack
```

The only file that touches the Shopify network is [`src/shopify/realClient.ts`](src/shopify/realClient.ts); it implements the exact same `ShopifyClient` interface as the mock, so all business logic and tests are unchanged. The per-store field mapping is the short integration step called out in that file.

### Schedule it

Runs as a one-shot process, so any scheduler works — cron, a GitHub Action, or a Railway/Render cron job:

```cron
0 8 * * *  cd /path/to/bot && npm start -- --source=shopify --notify=report,slack
```

---

## Why this isn't a throwaway zap

- **Retry + backoff** (`src/lib/retry.ts`) — survives Shopify's 429 rate limits and transient 5xx instead of dying silently.
- **Idempotent alerting** (`src/lib/idempotency.ts`) — run it hourly and a given low-stock variant or refund alerts **once**, not every run. Re-notification trains owners to ignore the channel.
- **Structured JSONL logging** (`src/lib/logger.ts`) — every run is greppable and ships into any log aggregator.
- **Swappable data source** — `ShopifyClient` interface with a mock adapter (fixtures) and a real adapter (Admin API). Business logic is tested against the interface, not the network.
- **Fail-soft notifications** — a down Slack webhook never prevents the HTML report from being written.

## Architecture

```
config → ShopifyClient (mock | real)
             │
   ┌─────────┼──────────┐
 orders   inventory   refunds        ← fetched in parallel, each with retry
   │          │           │
 salesSummary lowStock  returns      ← pure, tested business logic
   └──────────┼───────────┘
          DailyReport
              │
     notify → console / HTML+MD report / Slack   ← idempotent, fail-soft
```

## Stack

TypeScript · Node 20 · Vitest · zero runtime dependencies (native `fetch`).

---

## More e-commerce automation demos

- **[shopify-order-flow](https://github.com/asdakif/shopify-order-flow)** — event-driven per-order automation: new order → Google Sheet + welcome email + Slack, idempotent and fail-soft.
- **[shopify-supplier-sync](https://github.com/asdakif/shopify-supplier-sync)** — safe price/stock sync from a supplier feed with a change-ratio guard and dry-run diff.
- More on my GitHub: **[github.com/asdakif](https://github.com/asdakif)**

---

*Built by Akif — automation & backend integration for e-commerce. Need a custom version for your store or workflow? Let's talk.*
