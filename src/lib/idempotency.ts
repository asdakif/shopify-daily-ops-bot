import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";

/**
 * File-backed idempotency store. Guarantees the bot never sends the same alert
 * twice — if it runs every hour, a given low-stock variant or refund fires once,
 * not on every run. A naive automation re-notifies on every trigger and trains
 * the store owner to ignore the channel.
 */
export class IdempotencyStore {
  private readonly path: string;
  private seen: Set<string>;

  constructor(path = ".state/seen-keys.json") {
    this.path = path;
    this.seen = new Set();
    if (existsSync(path)) {
      try {
        const data = JSON.parse(readFileSync(path, "utf8")) as string[];
        this.seen = new Set(data);
      } catch {
        // Corrupt state file is non-fatal: start clean rather than crash the run.
        this.seen = new Set();
      }
    }
  }

  has(key: string): boolean {
    return this.seen.has(key);
  }

  /** Record a key and persist. Returns true if it was newly added. */
  add(key: string): boolean {
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    this.flush();
    return true;
  }

  private flush(): void {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify([...this.seen]), "utf8");
  }
}
