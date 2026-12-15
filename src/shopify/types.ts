/**
 * Minimal Shopify domain types — only the fields the ops bot actually needs.
 * Shaped to match the Shopify Admin REST API so the mock and real clients are
 * interchangeable (see client.ts).
 */

export interface Money {
  amount: number;
  currencyCode: string;
}

export interface LineItem {
  productId: string;
  variantId: string;
  title: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  name: string; // e.g. "#1001"
  createdAt: string; // ISO 8601
  financialStatus: "paid" | "pending" | "refunded" | "partially_refunded";
  totalPrice: number;
  currencyCode: string;
  lineItems: LineItem[];
}

export interface InventoryItem {
  productId: string;
  variantId: string;
  title: string;
  sku: string;
  available: number;
}

export interface Refund {
  id: string;
  orderId: string;
  orderName: string;
  createdAt: string; // ISO 8601
  amount: number;
  currencyCode: string;
  reason: string | null;
}

/** A time window, inclusive of `since`, exclusive of `until`. */
export interface DateRange {
  since: Date;
  until: Date;
}
