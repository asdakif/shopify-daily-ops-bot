import type { DateRange } from "./shopify/types.js";
import type { SalesSummary } from "./jobs/salesSummary.js";
import type { LowStockReport } from "./jobs/lowStock.js";
import type { ReturnsReport } from "./jobs/returns.js";

export interface DailyReport {
  generatedAt: string;
  range: { since: string; until: string };
  storeLabel: string;
  sales: SalesSummary;
  lowStock: LowStockReport;
  returns: ReturnsReport;
}

export function buildReport(
  storeLabel: string,
  range: DateRange,
  sales: SalesSummary,
  lowStock: LowStockReport,
  returns: ReturnsReport,
  now: Date = new Date(),
): DailyReport {
  return {
    generatedAt: now.toISOString(),
    range: { since: range.since.toISOString(), until: range.until.toISOString() },
    storeLabel,
    sales,
    lowStock,
    returns,
  };
}

export function money(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}
