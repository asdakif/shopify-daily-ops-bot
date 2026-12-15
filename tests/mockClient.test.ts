import { describe, it, expect } from "vitest";
import { MockShopifyClient } from "../src/shopify/mockClient.js";

const now = new Date("2026-12-15T12:00:00.000Z");
const last24h = { since: new Date(now.getTime() - 24 * 3_600_000), until: now };

describe("MockShopifyClient", () => {
  it("resolves relative fixture timestamps into the requested window", async () => {
    const client = new MockShopifyClient(now);
    const orders = await client.getOrders(last24h);
    // Fixture order #0992 is 30h ago → must be excluded from a 24h window.
    expect(orders.find((o) => o.name === "#0992")).toBeUndefined();
    // Everything returned must fall inside the window.
    for (const o of orders) {
      const t = new Date(o.createdAt).getTime();
      expect(t).toBeGreaterThanOrEqual(last24h.since.getTime());
      expect(t).toBeLessThan(last24h.until.getTime());
    }
    expect(orders.length).toBeGreaterThan(0);
  });

  it("computes order totals from line items", async () => {
    const client = new MockShopifyClient(now);
    const orders = await client.getOrders(last24h);
    const first = orders.find((o) => o.name === "#1001");
    expect(first?.totalPrice).toBe(48); // 2 × 24.00
  });

  it("excludes refunds older than the window", async () => {
    const client = new MockShopifyClient(now);
    const refunds = await client.getRefunds(last24h);
    // r-902 is 40h ago → excluded; r-900 (6h) and r-901 (10.5h) included.
    expect(refunds.map((r) => r.id).sort()).toEqual(["r-900", "r-901"]);
  });
});
