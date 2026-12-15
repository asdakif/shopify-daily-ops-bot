import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { DailyReport } from "../report.js";
import type { NotifyChannel } from "../config.js";
import { renderHtml, renderSlack, renderText } from "./renderers.js";
import { renderMarkdown } from "./markdown.js";
import { withRetry } from "../lib/retry.js";
import { log } from "../lib/logger.js";

export interface NotifyResult {
  channel: NotifyChannel;
  ok: boolean;
  detail: string;
}

export interface NotifyDeps {
  slackWebhookUrl?: string | undefined;
  reportsDir?: string;
  fetchImpl?: typeof fetch;
}

/**
 * Fan a report out to every configured channel. A failure in one channel is
 * logged and reported but never aborts the others — a down Slack webhook must
 * not prevent the HTML report from being written.
 */
export async function notify(
  report: DailyReport,
  channels: NotifyChannel[],
  deps: NotifyDeps = {},
): Promise<NotifyResult[]> {
  const results: NotifyResult[] = [];
  for (const channel of channels) {
    try {
      const detail = await dispatch(channel, report, deps);
      results.push({ channel, ok: true, detail });
    } catch (err) {
      log.error("notify channel failed", { channel, error: String(err) });
      results.push({ channel, ok: false, detail: String(err) });
    }
  }
  return results;
}

async function dispatch(channel: NotifyChannel, report: DailyReport, deps: NotifyDeps): Promise<string> {
  switch (channel) {
    case "console":
      process.stdout.write("\n" + renderText(report) + "\n\n");
      return "printed to stdout";

    case "report": {
      const dir = deps.reportsDir ?? "reports";
      mkdirSync(dir, { recursive: true });
      const stamp = report.generatedAt.slice(0, 10);
      const htmlPath = join(dir, `daily-report-${stamp}.html`);
      const mdPath = join(dir, `daily-report-${stamp}.md`);
      writeFileSync(htmlPath, renderHtml(report), "utf8");
      writeFileSync(mdPath, renderMarkdown(report), "utf8");
      return `wrote ${htmlPath} and ${mdPath}`;
    }

    case "slack": {
      if (!deps.slackWebhookUrl) throw new Error("slack channel selected but no webhook URL provided");
      const doFetch = deps.fetchImpl ?? fetch;
      await withRetry(
        async () => {
          const res = await doFetch(deps.slackWebhookUrl!, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(renderSlack(report)),
          });
          if (!res.ok) {
            const err = new Error(`Slack webhook returned ${res.status}`);
            (err as Error & { retryable: boolean }).retryable = res.status === 429 || res.status >= 500;
            throw err;
          }
        },
        { label: "slack webhook", isRetryable: (e) => (e as { retryable?: boolean }).retryable === true },
      );
      return "posted to Slack";
    }
  }
}
