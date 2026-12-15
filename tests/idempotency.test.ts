import { describe, it, expect, afterEach } from "vitest";
import { rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { IdempotencyStore } from "../src/lib/idempotency.js";

const dirs: string[] = [];
function tmpPath(): string {
  const dir = mkdtempSync(join(tmpdir(), "idem-"));
  dirs.push(dir);
  return join(dir, "seen.json");
}

afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("IdempotencyStore", () => {
  it("adds a key once and reports it as not-new the second time", () => {
    const store = new IdempotencyStore(tmpPath());
    expect(store.add("alert:1")).toBe(true);
    expect(store.add("alert:1")).toBe(false);
    expect(store.has("alert:1")).toBe(true);
  });

  it("persists across instances (survives process restarts)", () => {
    const path = tmpPath();
    const first = new IdempotencyStore(path);
    first.add("refund:900");

    const second = new IdempotencyStore(path);
    expect(second.has("refund:900")).toBe(true);
    expect(second.add("refund:900")).toBe(false);
  });

  it("starts clean when the state file is missing", () => {
    const store = new IdempotencyStore(tmpPath());
    expect(store.has("anything")).toBe(false);
  });
});
