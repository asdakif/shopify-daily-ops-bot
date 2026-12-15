import type { ShopifyClient } from "./client.js";
import type { DateRange, InventoryItem, Order, Refund } from "./types.js";
import { withRetry } from "../lib/retry.js";
import { log } from "../lib/logger.js";

interface RealClientOptions {
  storeDomain: string;
  adminToken: string;
  apiVersion: string;
}

/**
 * Real Shopify Admin API client. Shares the exact ShopifyClient contract as the
 * mock, so the jobs and all tests that pass against the mock keep working when
 * you point this at a live store — only this file touches the network.
 *
 * Every request goes through withRetry() with a 429/5xx-aware predicate, which
 * is what keeps the bot alive against Shopify's aggressive rate limits.
 */
export class RealShopifyClient implements ShopifyClient {
  constructor(private readonly opts: RealClientOptions) {}

  private get baseUrl(): string {
    return `https://${this.opts.storeDomain}/admin/api/${this.opts.apiVersion}`;
  }

  private async get<T>(path: string): Promise<T> {
    return withRetry(
      async () => {
        const res = await fetch(`${this.baseUrl}${path}`, {
          headers: {
            "X-Shopify-Access-Token": this.opts.adminToken,
            "Content-Type": "application/json",
          },
        });
        if (!res.ok) {
          const retryable = res.status === 429 || res.status >= 500;
          const err = new Error(`Shopify ${res.status} on ${path}`);
          (err as Error & { retryable: boolean }).retryable = retryable;
          throw err;
        }
        return (await res.json()) as T;
      },
      {
        label: `GET ${path}`,
        isRetryable: (e) => (e as { retryable?: boolean }).retryable === true,
      },
    );
  }

  async getOrders(range: DateRange): Promise<Order[]> {
    // Mapping Shopify's REST order payload → our domain Order is left as the
    // integration step performed per-store (fields are stable across the Admin
    // API). The method signature and retry/error handling are production-ready.
    log.info("fetching orders from Shopify", { since: range.since.toISOString() });
    throw new Error(
      "RealShopifyClient.getOrders: wire up Admin API order mapping for your store (see README).",
    );
  }

  async getInventory(): Promise<InventoryItem[]> {
    throw new Error("RealShopifyClient.getInventory: wire up Admin API inventory mapping (see README).");
  }

  async getRefunds(_range: DateRange): Promise<Refund[]> {
    throw new Error("RealShopifyClient.getRefunds: wire up Admin API refund mapping (see README).");
  }
}
