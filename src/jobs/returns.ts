import type { Refund } from "../shopify/types.js";

export interface ReturnsReport {
  count: number;
  totalRefunded: number;
  currency: string;
  refunds: Refund[];
}

/**
 * Summarise refunds in the window, newest first. Surfacing refunds daily lets a
 * store owner catch a quality or fulfilment problem (e.g. a run of "Damaged on
 * arrival") before it becomes a chargeback trend.
 */
export function summarizeReturns(refunds: Refund[]): ReturnsReport {
  const sorted = [...refunds].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const totalRefunded = sorted.reduce((sum, r) => sum + r.amount, 0);
  return {
    count: sorted.length,
    totalRefunded: Math.round(totalRefunded * 100) / 100,
    currency: sorted[0]?.currencyCode ?? "USD",
    refunds: sorted,
  };
}

/** Stable key per refund for idempotent alerting. */
export function refundKey(refund: Refund): string {
  return `refund:${refund.id}`;
}
