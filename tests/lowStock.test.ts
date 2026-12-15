import { describe, it, expect } from "vitest";
import { findLowStock } from "../src/jobs/lowStock.js";
import type { InventoryItem } from "../src/shopify/types.js";

const inv: InventoryItem[] = [
  { productId: "a", variantId: "a1", title: "A", sku: "A", available: 42 },
  { productId: "b", variantId: "b1", title: "B", sku: "B", available: 3 },
  { productId: "c", variantId: "c1", title: "C", sku: "C", available: 0 },
  { productId: "d", variantId: "d1", title: "D", sku: "D", available: 5 },
];

describe("findLowStock", () => {
  it("returns only items at or below threshold", () => {
    const r = findLowStock(inv, 5);
    expect(r.entries.map((e) => e.sku)).toEqual(["C", "B", "D"]); // out-of-stock first, then ascending
    expect(r.entries.map((e) => e.sku)).not.toContain("A");
  });

  it("flags and counts out-of-stock variants", () => {
    const r = findLowStock(inv, 5);
    expect(r.outOfStockCount).toBe(1);
    expect(r.entries.find((e) => e.sku === "C")?.outOfStock).toBe(true);
    expect(r.entries.find((e) => e.sku === "B")?.outOfStock).toBe(false);
  });

  it("returns an empty report when everything is well stocked", () => {
    expect(findLowStock(inv, 0).entries).toHaveLength(1); // only the 0-stock item is <= 0
    expect(findLowStock([{ productId: "x", variantId: "x1", title: "X", sku: "X", available: 99 }], 5).entries).toHaveLength(0);
  });
});
