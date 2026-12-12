// @vitest-environment node
/**
 * Dependabot proposes no TypeScript the lint config can't take: its ignore
 * rule starts where eslint-config-next's and typescript-eslint's TypeScript
 * range stops. When either widens, this fails, and the rule moves with it.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");
const CONFIG = readFileSync(path.join(ROOT, ".github/dependabot.yml"), "utf8");

/** Where a package's TypeScript range stops: `>=4.8.4 <6.1.0` stops at 6.1. */
function typescriptStop(pkg: string): string {
  const { peerDependencies } = JSON.parse(readFileSync(path.join(ROOT, "node_modules", pkg, "package.json"), "utf8"));
  const [, major, minor] = /<\s*(\d+)\.(\d+)(?:\.0)?\s*$/.exec(peerDependencies.typescript) ?? [];
  return `${major}.${minor}`;
}

/** The version Dependabot's typescript rule starts ignoring at. */
const ignoredFrom = /dependency-name: "typescript"\n\s+versions: \[">= (\d+\.\d+)"\]/.exec(CONFIG)?.[1];

describe("Dependabot and TypeScript", () => {
  it("ignores TypeScript from where the lint config's range stops", () => {
    expect(ignoredFrom).toBeDefined();
    expect(typescriptStop("eslint-config-next")).toBe(ignoredFrom);
    expect(typescriptStop("typescript-eslint")).toBe(ignoredFrom);
  });

  it("still lets in the TypeScript the site is on", () => {
    const { devDependencies } = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const [major, minor] = String(devDependencies.typescript).replace(/^[^\d]*/, "").split(".").map(Number);
    const [stopMajor, stopMinor] = ignoredFrom!.split(".").map(Number);
    expect(major < stopMajor || (major === stopMajor && minor < stopMinor)).toBe(true);
  });
});
