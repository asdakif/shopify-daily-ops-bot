import type { DateRange, InventoryItem, Order, Refund } from "./types.js";

/**
 * The only contract the jobs depend on. Both the mock client (fixtures) and the
 * real client (Shopify Admin API) implement this, so switching data sources is a
 * one-line change and the business logic is tested against the same interface.
 */
export interface ShopifyClient {
  getOrders(range: DateRange): Promise<Order[]>;
  getInventory(): Promise<InventoryItem[]>;
  getRefunds(range: DateRange): Promise<Refund[]>;
}
