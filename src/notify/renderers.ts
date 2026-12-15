import type { DailyReport } from "../report.js";
import { money } from "../report.js";

const dt = (iso: string): string =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

/** Plain-text / terminal rendering. */
export function renderText(r: DailyReport): string {
  const lines: string[] = [];
  lines.push(`📊  DAILY OPS REPORT — ${r.storeLabel}`);
  lines.push(`    ${dt(r.range.since)} → ${dt(r.range.until)}`);
  lines.push("");
  lines.push(`💰  Sales`);
  lines.push(`    Revenue (paid): ${money(r.sales.grossRevenue, r.sales.currency)}`);
  lines.push(`    Orders: ${r.sales.totalOrders} (${r.sales.paidOrders} paid)`);
  lines.push(`    Units sold: ${r.sales.unitsSold}`);
  lines.push(`    Avg order value: ${money(r.sales.averageOrderValue, r.sales.currency)}`);
  if (r.sales.topProducts.length) {
    lines.push(`    Top products:`);
    for (const p of r.sales.topProducts) {
      lines.push(`      • ${p.title} — ${p.units} units, ${money(p.revenue, r.sales.currency)}`);
    }
  }
  lines.push("");
  lines.push(`📦  Low stock (≤ ${r.lowStock.threshold})`);
  if (!r.lowStock.entries.length) {
    lines.push(`    All good — nothing at or below threshold.`);
  } else {
    for (const e of r.lowStock.entries) {
      const tag = e.outOfStock ? "OUT OF STOCK" : `${e.available} left`;
      lines.push(`    • ${e.title} (${e.sku}) — ${tag}`);
    }
  }
  lines.push("");
  lines.push(`↩️   Refunds`);
  if (!r.returns.count) {
    lines.push(`    None in this window.`);
  } else {
    lines.push(`    ${r.returns.count} refunds, ${money(r.returns.totalRefunded, r.returns.currency)} total`);
    for (const rf of r.returns.refunds) {
      lines.push(`    • ${rf.orderName} — ${money(rf.amount, rf.currencyCode)} (${rf.reason ?? "no reason"})`);
    }
  }
  return lines.join("\n");
}

/** Slack Block Kit payload (compact mrkdwn). */
export function renderSlack(r: DailyReport): { text: string; blocks: unknown[] } {
  const topProducts = r.sales.topProducts
    .map((p) => `• ${p.title} — ${p.units} units, ${money(p.revenue, r.sales.currency)}`)
    .join("\n");
  const lowStock = r.lowStock.entries.length
    ? r.lowStock.entries
        .map((e) => `• ${e.title} (${e.sku}) — ${e.outOfStock ? "*OUT OF STOCK*" : `${e.available} left`}`)
        .join("\n")
    : "All good — nothing low.";
  const refunds = r.returns.count
    ? `${r.returns.count} refunds, *${money(r.returns.totalRefunded, r.returns.currency)}*`
    : "None.";

  const text = `Daily Ops Report — ${r.storeLabel}: ${money(r.sales.grossRevenue, r.sales.currency)} revenue, ${r.sales.paidOrders} paid orders`;

  return {
    text,
    blocks: [
      { type: "header", text: { type: "plain_text", text: `📊 Daily Ops — ${r.storeLabel}` } },
      {
        type: "section",
        fields: [
          { type: "mrkdwn", text: `*Revenue (paid)*\n${money(r.sales.grossRevenue, r.sales.currency)}` },
          { type: "mrkdwn", text: `*Orders*\n${r.sales.totalOrders} (${r.sales.paidOrders} paid)` },
          { type: "mrkdwn", text: `*Units*\n${r.sales.unitsSold}` },
          { type: "mrkdwn", text: `*Avg order*\n${money(r.sales.averageOrderValue, r.sales.currency)}` },
        ],
      },
      { type: "section", text: { type: "mrkdwn", text: `*Top products*\n${topProducts || "—"}` } },
      { type: "section", text: { type: "mrkdwn", text: `*📦 Low stock (≤ ${r.lowStock.threshold})*\n${lowStock}` } },
      { type: "section", text: { type: "mrkdwn", text: `*↩️ Refunds*\n${refunds}` } },
    ],
  };
}

/** Standalone HTML report — the artifact you screenshot for the Loom/portfolio. */
export function renderHtml(r: DailyReport): string {
  const rows = (cells: string[]) => `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
  const topRows = r.sales.topProducts
    .map((p) => rows([p.title, String(p.units), money(p.revenue, r.sales.currency)]))
    .join("");
  const lowRows = r.lowStock.entries
    .map((e) =>
      rows([
        e.title,
        e.sku,
        e.outOfStock ? `<span class="bad">OUT OF STOCK</span>` : `<span class="warn">${e.available} left</span>`,
      ]),
    )
    .join("");
  const refundRows = r.returns.refunds
    .map((rf) => rows([rf.orderName, money(rf.amount, rf.currencyCode), rf.reason ?? "—"]))
    .join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Daily Ops Report — ${r.storeLabel}</title>
<style>
  :root { --bg:#0f1115; --card:#181b22; --line:#262b36; --text:#e7eaf0; --muted:#9aa4b2; --accent:#5b8cff; --good:#36c48f; --warn:#f5a623; --bad:#ff5c5c; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 -apple-system,Segoe UI,Roboto,sans-serif; padding:32px; }
  .wrap { max-width:760px; margin:0 auto; }
  h1 { font-size:22px; margin:0 0 4px; }
  .sub { color:var(--muted); margin-bottom:24px; font-size:13px; }
  .grid { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:24px; }
  .kpi { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:16px; }
  .kpi .label { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.04em; }
  .kpi .value { font-size:22px; font-weight:650; margin-top:6px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px 20px; margin-bottom:18px; }
  .card h2 { font-size:15px; margin:0 0 12px; }
  table { width:100%; border-collapse:collapse; font-size:14px; }
  td { padding:8px 6px; border-top:1px solid var(--line); }
  tr:first-child td { border-top:none; }
  .warn { color:var(--warn); font-weight:600; } .bad { color:var(--bad); font-weight:700; } .good { color:var(--good); }
  .empty { color:var(--muted); }
  footer { color:var(--muted); font-size:12px; margin-top:8px; }
</style></head>
<body><div class="wrap">
  <h1>📊 Daily Ops Report — ${r.storeLabel}</h1>
  <div class="sub">${dt(r.range.since)} → ${dt(r.range.until)} · generated ${dt(r.generatedAt)}</div>
  <div class="grid">
    <div class="kpi"><div class="label">Revenue (paid)</div><div class="value">${money(r.sales.grossRevenue, r.sales.currency)}</div></div>
    <div class="kpi"><div class="label">Orders</div><div class="value">${r.sales.totalOrders}</div></div>
    <div class="kpi"><div class="label">Units sold</div><div class="value">${r.sales.unitsSold}</div></div>
    <div class="kpi"><div class="label">Avg order</div><div class="value">${money(r.sales.averageOrderValue, r.sales.currency)}</div></div>
  </div>
  <div class="card"><h2>🏆 Top products</h2><table>${topRows || `<tr><td class="empty">No paid orders in window.</td></tr>`}</table></div>
  <div class="card"><h2>📦 Low stock (≤ ${r.lowStock.threshold}) — ${r.lowStock.outOfStockCount} out of stock</h2><table>${lowRows || `<tr><td class="empty good">All good — nothing low.</td></tr>`}</table></div>
  <div class="card"><h2>↩️ Refunds — ${money(r.returns.totalRefunded, r.returns.currency)} across ${r.returns.count}</h2><table>${refundRows || `<tr><td class="empty">None in this window.</td></tr>`}</table></div>
  <footer>Generated by shopify-daily-ops-bot · retries + idempotency + structured logging built in.</footer>
</div></body></html>`;
}
