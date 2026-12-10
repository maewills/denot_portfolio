/**
 * How every script here ends when it fails: one line saying what went wrong
 * (for Notion, what to do about it), and the stack only with DEBUG set. A
 * failure the script expects calls `fail` with its own words.
 */
import { existsSync, readFileSync } from "node:fs";

import { errorText } from "../src/lib/log/log";
import { notionErrorText } from "../src/lib/notion/config";

/** Stop with `message`, and a failing exit code. */
export function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/** A JSON file's contents; a file that cannot be read, or is not JSON, stops the script, naming it. */
export function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    fail(`Could not read ${file} as JSON (${errorText(error)}): fix it, then run this again.`);
  }
}

/** A JSON file's contents, or `fallback` when there is no such file; one there but unreadable stops the script, as `readJson` does. */
export const readJsonIfPresent = <T>(file: string, fallback: T): T => (existsSync(file) ? (readJson(file) as T) : fallback);

/** Run `main`; if it throws, say so in one line and fail. */
export function run(main: () => Promise<void> | void): void {
  Promise.resolve()
    .then(main)
    .catch((error: unknown) => {
      if (process.env.DEBUG) console.error(error);
      fail(notionErrorText(error, "anything"));
    });
}
