import { loadConfig } from "./config.js";
import { MockShopifyClient } from "./shopify/mockClient.js";
import { RealShopifyClient } from "./shopify/realClient.js";
import type { ShopifyClient } from "./shopify/client.js";
import type { DateRange } from "./shopify/types.js";
import { computeSalesSummary } from "./jobs/salesSummary.js";
import { findLowStock, lowStockKey } from "./jobs/lowStock.js";
import { summarizeReturns, refundKey } from "./jobs/returns.js";
import { buildReport } from "./report.js";
import { notify } from "./notify/index.js";
import { IdempotencyStore } from "./lib/idempotency.js";
import { log } from "./lib/logger.js";

function lastDay(now: Date): DateRange {
  return { since: new Date(now.getTime() - 24 * 3_600_000), until: now };
}

export async function run(now: Date = new Date()): Promise<number> {
  const config = loadConfig();
  const range = lastDay(now);

  const client: ShopifyClient =
    config.source === "mock"
      ? new MockShopifyClient(now)
      : new RealShopifyClient({
          storeDomain: config.shopify.storeDomain!,
          adminToken: config.shopify.adminToken!,
          apiVersion: config.shopify.apiVersion,
        });

  const storeLabel = config.source === "mock" ? "Demo Store (mock)" : config.shopify.storeDomain!;
  log.info("ops run started", { source: config.source, since: range.since.toISOString() });

  // Fetch in parallel — independent calls, each with its own retry/backoff.
  const [orders, inventory, refunds] = await Promise.all([
    client.getOrders(range),
    client.getInventory(),
    client.getRefunds(range),
  ]);

  const sales = computeSalesSummary(orders);
  const lowStock = findLowStock(inventory, config.lowStockThreshold);
  const returns = summarizeReturns(refunds);

  // Idempotent alerting: count what is *new* since earlier runs today so repeated
  // runs don't re-notify the same low-stock variant or refund.
  const day = range.until.toISOString().slice(0, 10);
  const store = new IdempotencyStore();
  const newLowStock = lowStock.entries.filter((e) => store.add(lowStockKey(e, day))).length;
  const newRefunds = returns.refunds.filter((r) => store.add(refundKey(r))).length;
  log.info("alert dedupe", {
    lowStockTotal: lowStock.entries.length,
    lowStockNew: newLowStock,
    refundsTotal: returns.count,
    refundsNew: newRefunds,
  });

  const report = buildReport(storeLabel, range, sales, lowStock, returns, now);

  const results = await notify(report, config.notifyChannels, {
    slackWebhookUrl: config.slackWebhookUrl,
  });

  for (const r of results) {
    log[r.ok ? "info" : "error"]("notify result", { channel: r.channel, ok: r.ok, detail: r.detail });
  }

  const failures = results.filter((r) => !r.ok).length;
  log.info("ops run finished", {
    revenue: sales.grossRevenue,
    paidOrders: sales.paidOrders,
    lowStock: lowStock.entries.length,
    refunds: returns.count,
    notifyFailures: failures,
  });

  return failures > 0 ? 1 : 0;
}

// Entry point: never leave a dangling promise, always set an exit code.
run()
  .then((code) => process.exit(code))
  .catch((err) => {
    log.error("ops run crashed", { error: String(err), stack: (err as Error)?.stack });
    process.exit(1);
  });
