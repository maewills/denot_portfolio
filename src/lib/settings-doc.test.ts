// @vitest-environment node
/**
 * The Settings table in docs/development.md is the one list of what the
 * site can be set with (on Vercel, or in .env.local). It must name every setting the code
 * reads, and nothing the code no longer reads, or a deploy goes without a
 * setting nobody knew about.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");

/** Set by the platform or the tools, never by the site's owner. */
const PLATFORM = new Set(["NODE_ENV", "VERCEL_ENV", "VITEST", "HTTPS_PROXY", "DEBUG"]);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) return sources(file);
    return /\.(ts|tsx|mts|mjs)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name) ? [file] : [];
  });
}

/** Every setting the site's own code reads (its tests set their own). */
function read(): Set<string> {
  const files = [...sources(path.join(ROOT, "src")), ...sources(path.join(ROOT, "scripts")), path.join(ROOT, "next.config.ts")];
  const names = files.flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(/process\.env(?:\.([A-Z][A-Z0-9_]*)|\[["']([A-Z][A-Z0-9_]*)["']\])/g)].map(([, dot, bracket]) => dot ?? bracket),
  );
  return new Set(names.filter((name) => !PLATFORM.has(name)));
}

/** The Settings section of docs/development.md, to the next heading. */
const SECTION = /^## Settings\n([\s\S]*?)^## /m.exec(readFileSync(path.join(ROOT, "docs/development.md"), "utf8"))?.[1] ?? "";
/** Every setting it names; a prefix (`NEXT_PUBLIC_`) is not one. */
const named = new Set([...SECTION.matchAll(/`([A-Z][A-Z0-9_]{2,})`/g)].map(([, name]) => name).filter((name) => !name.endsWith("_")));

describe("the Settings in docs/development.md", () => {
  it("is there", () => {
    expect(SECTION).toContain("| Setting |");
  });

  it("names every setting the code reads", () => {
    expect([...read()].filter((name) => !named.has(name))).toEqual([]);
  });

  it("names nothing the code no longer reads", () => {
    const code = read();
    expect([...named].filter((name) => !code.has(name))).toEqual([]);
  });
});
