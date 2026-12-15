import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { ShopifyClient } from "./client.js";
import type { DateRange, InventoryItem, Order, Refund } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, "..", "..", "fixtures");

interface OrderFixture {
  id: string;
  name: string;
  hoursAgo: number;
  financialStatus: Order["financialStatus"];
  currencyCode: string;
  lineItems: Order["lineItems"];
}

interface RefundFixture {
  id: string;
  orderId: string;
  orderName: string;
  hoursAgo: number;
  amount: number;
  currencyCode: string;
  reason: string | null;
}

function load<T>(name: string): T {
  return JSON.parse(readFileSync(join(FIXTURES, name), "utf8")) as T;
}

function inRange(date: Date, range: DateRange): boolean {
  return date >= range.since && date < range.until;
}

/**
 * Mock Shopify client backed by JSON fixtures. Fixture timestamps are relative
 * (`hoursAgo`) and resolved against the current clock, so the demo always
 * produces a populated "last 24h" report regardless of when it runs — while
 * still honouring the requested date range (orders older than the window are
 * correctly excluded).
 */
export class MockShopifyClient implements ShopifyClient {
  constructor(private readonly now: Date = new Date()) {}

  private resolve(hoursAgo: number): Date {
    return new Date(this.now.getTime() - hoursAgo * 3_600_000);
  }

  async getOrders(range: DateRange): Promise<Order[]> {
    const fixtures = load<OrderFixture[]>("orders.json");
    return fixtures
      .map((f) => {
        const createdAt = this.resolve(f.hoursAgo);
        const totalPrice = f.lineItems.reduce((sum, li) => sum + li.price * li.quantity, 0);
        const order: Order = {
          id: f.id,
          name: f.name,
          createdAt: createdAt.toISOString(),
          financialStatus: f.financialStatus,
          totalPrice: Math.round(totalPrice * 100) / 100,
          currencyCode: f.currencyCode,
          lineItems: f.lineItems,
        };
        return { order, createdAt };
      })
      .filter(({ createdAt }) => inRange(createdAt, range))
      .map(({ order }) => order);
  }

  async getInventory(): Promise<InventoryItem[]> {
    return load<InventoryItem[]>("products.json");
  }

  async getRefunds(range: DateRange): Promise<Refund[]> {
    const fixtures = load<RefundFixture[]>("refunds.json");
    return fixtures
      .map((f) => {
        const createdAt = this.resolve(f.hoursAgo);
        const refund: Refund = {
          id: f.id,
          orderId: f.orderId,
          orderName: f.orderName,
          createdAt: createdAt.toISOString(),
          amount: f.amount,
          currencyCode: f.currencyCode,
          reason: f.reason,
        };
        return { refund, createdAt };
      })
      .filter(({ createdAt }) => inRange(createdAt, range))
      .map(({ refund }) => refund);
  }
}
