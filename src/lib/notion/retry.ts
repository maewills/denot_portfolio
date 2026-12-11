/**
 * A read Notion did not answer in time, or answered with a passing server
 * failure, tried again. The official client retries a throttle (429, 529)
 * itself, and a 500 or 503 to a GET, but never a timeout, a gateway's 502 or
 * 504, or any failure of a query (a POST, though the site's only read): so
 * one slow answer failed a whole render, and a Notion edit waited for the
 * next try to show (Vercel's logs, December 2026: "Request to Notion API has
 * timed out", attempt 0). Every call ./client.ts wraps in this only reads, so
 * asking again changes nothing in Notion.
 *
 */
import { logFor } from "@/lib/log/log";
import { notionErrorFields } from "./config";

const log = logFor("notion");

/** The client's code for a request Notion did not answer within its time. */
export const TIMEOUT = "notionhq_client_request_timeout";

/** Statuses worth asking again for, of every read: a gateway's passing failure. */
const GATEWAY = [502, 504];

/** Statuses the client already retries for a GET; a query (POST) asks for them here. */
export const SERVER = [500, 503];

/** Whether `error` is a passing failure worth asking again for: a timeout, or one of `statuses`. */
export function isTransientFailure(error: unknown, statuses: readonly number[] = GATEWAY): boolean {
  const { code, status } = notionErrorFields(error);
  return code === TIMEOUT || (status !== undefined && statuses.includes(status));
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type RetryOptions = {
  /** how many times to ask in all */
  tries?: number;
  /** the first wait between them, doubled each time */
  wait?: number;
  /** statuses worth asking again for besides a timeout and a gateway's */
  also?: readonly number[];
  /** how to wait (a test's clock) */
  sleep?: (ms: number) => Promise<void>;
};

/**
 * `request`, asked again after a timeout or a passing failure (a gateway's,
 * or one of `also`), up to `tries` times in all with a growing wait between.
 * Anything else (a bad token, a missing page, a throttle the client has
 * already waited out) is thrown at once, as is the last failure.
 */
export async function withRetry<T>(request: () => Promise<T>, { tries = 3, wait = 500, also = [], sleep = pause }: RetryOptions = {}): Promise<T> {
  const statuses = [...GATEWAY, ...also];
  for (let attempt = 1; ; attempt++) {
    try {
      return await request();
    } catch (error) {
      if (attempt >= tries || !isTransientFailure(error, statuses)) throw error;
      const { code, status } = notionErrorFields(error);
      const why = code === TIMEOUT ? "Notion did not answer in time" : `Notion answered ${status}`;
      log.warn(`${why}; asking again (${attempt + 1} of ${tries})`);
      await sleep(wait * 2 ** (attempt - 1));
    }
  }
}
