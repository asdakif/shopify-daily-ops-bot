/**
 * Central, validated configuration. Reads from CLI flags first, then env vars,
 * then safe defaults — and fails loudly if the real Shopify source is selected
 * without credentials, instead of silently producing empty reports.
 */

export type DataSource = "mock" | "shopify";
export type NotifyChannel = "console" | "report" | "slack";

export interface Config {
  source: DataSource;
  notifyChannels: NotifyChannel[];
  lowStockThreshold: number;
  slackWebhookUrl: string | undefined;
  shopify: {
    storeDomain: string | undefined;
    adminToken: string | undefined;
    apiVersion: string;
  };
}

function parseFlags(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const arg of argv) {
    const m = /^--([^=]+)=(.*)$/.exec(arg);
    if (m && m[1] !== undefined && m[2] !== undefined) out[m[1]] = m[2];
  }
  return out;
}

export function loadConfig(argv: string[] = process.argv.slice(2)): Config {
  const flags = parseFlags(argv);

  const source = (flags.source ?? process.env.DATA_SOURCE ?? "mock") as DataSource;
  if (source !== "mock" && source !== "shopify") {
    throw new Error(`Invalid --source "${source}". Use "mock" or "shopify".`);
  }

  const channelsRaw = flags.notify ?? process.env.NOTIFY_CHANNELS ?? "report,console";
  const notifyChannels = channelsRaw
    .split(",")
    .map((c) => c.trim())
    .filter((c): c is NotifyChannel => c === "console" || c === "report" || c === "slack");

  const config: Config = {
    source,
    notifyChannels,
    lowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD ?? 5),
    slackWebhookUrl: process.env.SLACK_WEBHOOK_URL || undefined,
    shopify: {
      storeDomain: process.env.SHOPIFY_STORE_DOMAIN || undefined,
      adminToken: process.env.SHOPIFY_ADMIN_TOKEN || undefined,
      apiVersion: process.env.SHOPIFY_API_VERSION ?? "2025-07",
    },
  };

  if (config.source === "shopify" && (!config.shopify.storeDomain || !config.shopify.adminToken)) {
    throw new Error(
      "source=shopify requires SHOPIFY_STORE_DOMAIN and SHOPIFY_ADMIN_TOKEN (see .env.example).",
    );
  }
  if (config.notifyChannels.includes("slack") && !config.slackWebhookUrl) {
    throw new Error("notify includes 'slack' but SLACK_WEBHOOK_URL is not set.");
  }

  return config;
}
