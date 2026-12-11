// @vitest-environment node
/**
 * A read asked again after a timeout or a passing failure (./retry.ts), and
 * nothing else: a refusal, a missing page or a throttle the client has
 * already waited out is thrown at once.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { isTransientFailure, SERVER, TIMEOUT, withRetry } from "./retry";

const timeout = () => Object.assign(new Error("Request to Notion API has timed out"), { code: TIMEOUT });
const status = (n: number) => Object.assign(new Error(`status ${n}`), { status: n });

/** A request that fails with each of `failures` in turn, then answers. */
function flaky(...failures: Error[]) {
  const request = vi.fn(async () => {
    const failure = failures.shift();
    if (failure) throw failure;
    return "the rows";
  });
  return request;
}

/** Waits recorded, never slept. */
function clock() {
  const waits: number[] = [];
  return { waits, sleep: async (ms: number) => void waits.push(ms) };
}

afterEach(() => vi.restoreAllMocks());

describe("isTransientFailure", () => {
  it("is a timeout or a gateway's failure, and a server's only when asked for", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(isTransientFailure(timeout())).toBe(true);
    expect(isTransientFailure(status(502))).toBe(true);
    expect(isTransientFailure(status(504))).toBe(true);
    expect(isTransientFailure(status(500))).toBe(false);
    expect(isTransientFailure(status(500), [...SERVER])).toBe(true);
    for (const n of [400, 401, 403, 404, 409, 429]) expect(isTransientFailure(status(n), [502, 504, ...SERVER])).toBe(false);
    expect(isTransientFailure(undefined)).toBe(false);
    expect(isTransientFailure("a string")).toBe(false);
  });
});

describe("withRetry", () => {
  it("asks again after a timeout, waiting longer each time, and answers with the first answer", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const request = flaky(timeout(), status(504));
    const { waits, sleep } = clock();
    expect(await withRetry(request, { sleep })).toBe("the rows");
    expect(request).toHaveBeenCalledTimes(3);
    expect(waits).toEqual([500, 1000]);
    expect(warn.mock.calls.map(([line]) => line)).toEqual([
      "[notion] Notion did not answer in time; asking again (2 of 3)",
      "[notion] Notion answered 504; asking again (3 of 3)",
    ]);
  });

  it("throws the last failure when every try fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const last = timeout();
    const request = flaky(timeout(), timeout(), last);
    await expect(withRetry(request, clock())).rejects.toBe(last);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("throws anything else at once: a bad token, a missing page, a throttle already waited out", async () => {
    for (const n of [401, 404, 429]) {
      const request = flaky(status(n));
      await expect(withRetry(request, clock())).rejects.toMatchObject({ status: n });
      expect(request).toHaveBeenCalledTimes(1);
    }
  });

  it("asks again after a server's failure only where the client does not (a query)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(withRetry(flaky(status(503)), clock())).rejects.toMatchObject({ status: 503 });
    expect(await withRetry(flaky(status(503), status(500)), { ...clock(), also: SERVER })).toBe("the rows");
  });

  it("waits on the real clock by default", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const answer = withRetry(flaky(timeout()), { wait: 10 });
    await vi.advanceTimersByTimeAsync(10);
    expect(await answer).toBe("the rows");
    vi.useRealTimers();
  });
});
