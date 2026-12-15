import type { DailyReport } from "../report.js";
import { money } from "../report.js";

/** Markdown rendering — committed to the repo as a portfolio artifact and easy to paste into email/Notion. */
export function renderMarkdown(r: DailyReport): string {
  const out: string[] = [];
  out.push(`# 📊 Daily Ops Report — ${r.storeLabel}`);
  out.push("");
  out.push(`_${r.range.since} → ${r.range.until}_`);
  out.push("");
  out.push(`## 💰 Sales`);
  out.push(`| Metric | Value |`);
  out.push(`| --- | --- |`);
  out.push(`| Revenue (paid) | ${money(r.sales.grossRevenue, r.sales.currency)} |`);
  out.push(`| Orders | ${r.sales.totalOrders} (${r.sales.paidOrders} paid) |`);
  out.push(`| Units sold | ${r.sales.unitsSold} |`);
  out.push(`| Avg order value | ${money(r.sales.averageOrderValue, r.sales.currency)} |`);
  out.push("");
  if (r.sales.topProducts.length) {
    out.push(`**Top products**`);
    for (const p of r.sales.topProducts) {
      out.push(`- ${p.title} — ${p.units} units, ${money(p.revenue, r.sales.currency)}`);
    }
    out.push("");
  }
  out.push(`## 📦 Low stock (≤ ${r.lowStock.threshold})`);
  if (!r.lowStock.entries.length) {
    out.push(`All good — nothing at or below threshold.`);
  } else {
    for (const e of r.lowStock.entries) {
      out.push(`- ${e.title} (${e.sku}) — ${e.outOfStock ? "**OUT OF STOCK**" : `${e.available} left`}`);
    }
  }
  out.push("");
  out.push(`## ↩️ Refunds`);
  if (!r.returns.count) {
    out.push(`None in this window.`);
  } else {
    out.push(`${r.returns.count} refunds, ${money(r.returns.totalRefunded, r.returns.currency)} total`);
    for (const rf of r.returns.refunds) {
      out.push(`- ${rf.orderName} — ${money(rf.amount, rf.currencyCode)} (${rf.reason ?? "no reason"})`);
    }
  }
  out.push("");
  return out.join("\n");
}
