import { describe, it, expect, vi } from "vitest";
import { withRetry } from "../src/lib/retry.js";

const noSleep = () => Promise.resolve();

describe("withRetry", () => {
  it("returns immediately on success without retrying", async () => {
    const fn = vi.fn().mockResolvedValue("ok");
    const result = await withRetry(fn, { sleep: noSleep });
    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("retries a retryable error then succeeds", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("429"))
      .mockRejectedValueOnce(new Error("429"))
      .mockResolvedValue("recovered");
    const result = await withRetry(fn, { sleep: noSleep, retries: 5 });
    expect(result).toBe("recovered");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry when isRetryable returns false", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("400 bad request"));
    await expect(withRetry(fn, { sleep: noSleep, isRetryable: () => false })).rejects.toThrow("400");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("gives up after exhausting the retry budget", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("always down"));
    await expect(withRetry(fn, { sleep: noSleep, retries: 2 })).rejects.toThrow("always down");
    expect(fn).toHaveBeenCalledTimes(3); // initial + 2 retries
  });
});
