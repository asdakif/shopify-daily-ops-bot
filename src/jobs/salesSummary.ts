import type { Order } from "../shopify/types.js";

export interface ProductSales {
  productId: string;
  title: string;
  units: number;
  revenue: number;
}

export interface SalesSummary {
  totalOrders: number;
  paidOrders: number;
  grossRevenue: number;
  unitsSold: number;
  averageOrderValue: number;
  currency: string;
  topProducts: ProductSales[];
}

/**
 * Compute a daily sales summary from orders in the window. Revenue counts only
 * orders that are actually paid (paid or partially_refunded) — pending orders
 * are shown as a count but not as realised revenue, which is how a store owner
 * actually reads their day.
 */
export function computeSalesSummary(orders: Order[], topN = 3): SalesSummary {
  const realised = orders.filter(
    (o) => o.financialStatus === "paid" || o.financialStatus === "partially_refunded",
  );

  const grossRevenue = realised.reduce((sum, o) => sum + o.totalPrice, 0);

  const byProduct = new Map<string, ProductSales>();
  let unitsSold = 0;
  for (const order of realised) {
    for (const li of order.lineItems) {
      unitsSold += li.quantity;
      const existing = byProduct.get(li.productId);
      const revenue = li.price * li.quantity;
      if (existing) {
        existing.units += li.quantity;
        existing.revenue += revenue;
      } else {
        byProduct.set(li.productId, {
          productId: li.productId,
          title: li.title,
          units: li.quantity,
          revenue,
        });
      }
    }
  }

  const topProducts = [...byProduct.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, topN)
    .map((p) => ({ ...p, revenue: round(p.revenue) }));

  const currency = orders[0]?.currencyCode ?? "USD";

  return {
    totalOrders: orders.length,
    paidOrders: realised.length,
    grossRevenue: round(grossRevenue),
    unitsSold,
    averageOrderValue: realised.length ? round(grossRevenue / realised.length) : 0,
    currency,
    topProducts,
  };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
