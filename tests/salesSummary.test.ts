import { describe, it, expect } from "vitest";
import { computeSalesSummary } from "../src/jobs/salesSummary.js";
import type { Order } from "../src/shopify/types.js";

function order(partial: Partial<Order> & Pick<Order, "id" | "financialStatus" | "lineItems">): Order {
  const totalPrice = partial.lineItems.reduce((s, li) => s + li.price * li.quantity, 0);
  return {
    name: `#${partial.id}`,
    createdAt: new Date().toISOString(),
    totalPrice,
    currencyCode: "USD",
    ...partial,
  };
}

describe("computeSalesSummary", () => {
  it("counts only paid/partially_refunded orders as realised revenue", () => {
    const orders: Order[] = [
      order({ id: "1", financialStatus: "paid", lineItems: [{ productId: "a", variantId: "a1", title: "A", quantity: 2, price: 10 }] }),
      order({ id: "2", financialStatus: "pending", lineItems: [{ productId: "b", variantId: "b1", title: "B", quantity: 1, price: 50 }] }),
      order({ id: "3", financialStatus: "partially_refunded", lineItems: [{ productId: "a", variantId: "a1", title: "A", quantity: 1, price: 10 }] }),
    ];
    const s = computeSalesSummary(orders);
    expect(s.totalOrders).toBe(3);
    expect(s.paidOrders).toBe(2);
    expect(s.grossRevenue).toBe(30); // 20 + 10, pending excluded
    expect(s.unitsSold).toBe(3);
    expect(s.averageOrderValue).toBe(15);
  });

  it("aggregates units/revenue per product and ranks top products by revenue", () => {
    const orders: Order[] = [
      order({ id: "1", financialStatus: "paid", lineItems: [{ productId: "cheap", variantId: "c1", title: "Cheap", quantity: 10, price: 1 }] }),
      order({ id: "2", financialStatus: "paid", lineItems: [{ productId: "pricey", variantId: "p1", title: "Pricey", quantity: 1, price: 100 }] }),
    ];
    const s = computeSalesSummary(orders, 2);
    expect(s.topProducts[0]?.title).toBe("Pricey");
    expect(s.topProducts[0]?.revenue).toBe(100);
    expect(s.topProducts[1]?.title).toBe("Cheap");
  });

  it("handles an empty day without dividing by zero", () => {
    const s = computeSalesSummary([]);
    expect(s.grossRevenue).toBe(0);
    expect(s.averageOrderValue).toBe(0);
    expect(s.topProducts).toEqual([]);
  });
});
