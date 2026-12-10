// @vitest-environment node
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "../src/lib/copy/site-copy";
import { PAGE_SLUGS } from "../src/lib/pages/page-body";

/** `run` hands back the script's main to call; `fail` stops the test where it would stop the script. */
const runner = vi.hoisted(() => ({ main: undefined as undefined | (() => void) }));
vi.mock("./run", async (original) => ({
  ...(await original<object>()),
  run: (main: () => void) => {
    runner.main = main;
  },
  fail: (message: string) => {
    throw new Error(`fail: ${message}`);
  },
}));

const dir = mkdtempSync(path.join(tmpdir(), "page-body-"));
const argv = process.argv;
let printed: string[];

/** Run the script with `args`, and what it printed, as JSON. */
async function run(...args: string[]) {
  process.argv = ["node", "notion-page-body.ts", ...args];
  await import("./notion-page-body");
  runner.main!();
  return JSON.parse(printed.join("\n")) as Record<string, { type: string; [k: string]: unknown }[]>;
}

const texts = (blocks: { type: string; [k: string]: unknown }[]) =>
  blocks.map((b) => (b[b.type] as { rich_text: { text: { content: string } }[] }).rich_text.map((r) => r.text.content).join(""));

beforeEach(() => {
  vi.resetModules();
  runner.main = undefined;
  printed = [];
  vi.spyOn(console, "log").mockImplementation((line: string) => void printed.push(line));
});

afterEach(() => {
  process.argv = argv;
});

describe("npm run notion:page-body", () => {
  it("prints every page's body, in the code's words", async () => {
    const out = await run();
    expect(Object.keys(out)).toEqual([...PAGE_SLUGS]);
    for (const slug of PAGE_SLUGS) expect(out[slug].length, slug).toBeGreaterThan(0);
    expect(texts(out.links)).toContain(`${DEFAULT_COPY["links.item.2.label"]}: ${DEFAULT_COPY["links.item.2.note"]}`);
  });

  it("prints only the pages asked for", async () => {
    expect(Object.keys(await run("links", "cv"))).toEqual(["links", "cv"]);
  });

  it("writes Site Copy's words from --copy over the code's, trimmed and without em dashes", async () => {
    const file = path.join(dir, "copy.json");
    writeFileSync(file, JSON.stringify({ "links.item.2.note": "  Old jobs \u2014 new jobs  " }));
    const out = await run("--copy", file, "links");
    expect(Object.keys(out)).toEqual(["links"]);
    const line = texts(out.links)[1];
    expect(line.startsWith(`${DEFAULT_COPY["links.item.2.label"]}: Old jobs`)).toBe(true);
    expect(line).not.toMatch(/\u2014|\s$/);
  });

  it("stops on a page with no row of its own, naming the pages there are", async () => {
    await expect(run("nope", "cv")).rejects.toThrow(/No page has a row of its own called nope\. The pages are: cv, about, links/);
    expect(printed).toEqual([]);
  });

  it("stops when --copy names no file", async () => {
    await expect(run("--copy")).rejects.toThrow("fail: --copy needs a file");
  });

  it("stops on a copy file that is not an object", async () => {
    const list = path.join(dir, "list.json");
    writeFileSync(list, "[1, 2]");
    await expect(run("--copy", list)).rejects.toThrow(`fail: ${list} should hold an object of slot`);
  });

  it("stops on a copy file whose words are not text", async () => {
    const notText = path.join(dir, "number.json");
    writeFileSync(notText, '{"links.item.1.label": 3}');
    await expect(run("--copy", notText)).rejects.toThrow('the words of "links.item.1.label" should be text');
  });
});
