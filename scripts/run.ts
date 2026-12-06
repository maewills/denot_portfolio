/**
 * How every script here ends when it fails: one line saying what went wrong
 * (for Notion, what to do about it), and the stack only with DEBUG set. A
 * failure the script expects calls `fail` with its own words.
 */
import { notionRefusal } from "../src/lib/notion/config";

/** Stop with `message`, and a failing exit code. */
export function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** Run `main`; if it throws, say so in one line and fail. */
export function run(main: () => Promise<void> | void): void {
  Promise.resolve()
    .then(main)
    .catch((error: unknown) => {
      if (process.env.DEBUG) console.error(error);
      fail(notionRefusal(error) ?? (error instanceof Error ? error.message : String(error)));
    });
}
