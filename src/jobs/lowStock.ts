import type { InventoryItem } from "../shopify/types.js";

export interface LowStockEntry extends InventoryItem {
  outOfStock: boolean;
}

export interface LowStockReport {
  threshold: number;
  entries: LowStockEntry[];
  outOfStockCount: number;
}

/**
 * Find variants at or below the low-stock threshold, out-of-stock first, then
 * ascending by quantity — the order the person restocking actually wants.
 */
export function findLowStock(inventory: InventoryItem[], threshold: number): LowStockReport {
  const entries = inventory
    .filter((item) => item.available <= threshold)
    .map((item) => ({ ...item, outOfStock: item.available === 0 }))
    .sort((a, b) => a.available - b.available);

  return {
    threshold,
    entries,
    outOfStockCount: entries.filter((e) => e.outOfStock).length,
  };
}

/** Stable key per variant for idempotent alerting (one alert per variant per run-day). */
export function lowStockKey(entry: LowStockEntry, day: string): string {
  return `lowstock:${day}:${entry.variantId}`;
}
