// @vitest-environment node
/**
 * The site's redirects, headers and analytics proxy (next.config.ts). The
 * pictures filed away from the root of public/, and the paintings encoded to
 * WebP, still answer at their old addresses, each sent for good to a file
 * that is there, and no old address is a file still there itself. Every page
 * carries the site's security headers. /ingest passes on to PostHog every
 * path the installed posthog-js asks for, and no other.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import config, { SECURITY_HEADERS } from "./next.config";
import { POSTHOG_ASSETS_ORIGIN, POSTHOG_INGEST_ORIGIN, POSTHOG_KEY } from "./src/lib/analytics/config";

const PUBLIC = path.join(__dirname, "public");
const there = (served: string) => existsSync(path.join(PUBLIC, decodeURI(served)));

describe("the pictures moved within public/", () => {
  it("send each old address, as a browser asks for it, to its file for good", async () => {
    const moved = (await config.redirects!()).filter(({ permanent, destination }) => permanent && /\.(png|webp)$/.test(destination));
    expect(moved.length).toBeGreaterThan(20);
    for (const { source, destination } of moved) {
      expect(there(destination), destination).toBe(true);
      expect(there(source), source).toBe(false);
      // a space is asked for as %20, and Next matches the address as asked
      expect(source, source).not.toMatch(/ /);
    }
    expect(moved).toContainEqual({ source: "/cat%201.png", destination: "/drawings/cat.png", permanent: true });
    expect(moved).toContainEqual({ source: "/moon.png", destination: "/scenes/moon.webp", permanent: true });
    // the paintings encoded to WebP (scripts/pictures.ts) still answer at their PNG addresses
    expect(moved).toContainEqual({ source: "/scenes/hero-landscape.png", destination: "/scenes/hero-landscape.webp", permanent: true });
    expect(moved).toContainEqual({ source: "/seasons/autumn/leaf-14.png", destination: "/seasons/autumn/leaf-14.webp", permanent: true });
  });
});

/** A route's source as Next matches it: strict, as every custom route is. */
async function matcher(source: string) {
  const { getPathMatch } = await import("next/dist/shared/lib/router/utils/path-match");
  return getPathMatch(source, { strict: true, removeUnnamedParams: true });
}

describe("the headers", () => {
  it("do not say which server sends the page", () => {
    expect(config.poweredByHeader).toBe(false);
  });

  it("are the site's security headers, on every page and file but /media's, which sends its own", async () => {
    const rules = await config.headers!();
    expect(rules).toHaveLength(1);
    const [{ source, headers }] = rules;
    expect(headers).toEqual(SECURITY_HEADERS);
    const match = await matcher(source);
    for (const page of ["/", "/about", "/field-notes/haunting-the-grid", "/work/starboard", "/llms.txt", "/_next/static/chunks/main.js", "/ingest/i/v0/e/", "/opengraph-image", "/media"]) {
      expect(match(page), page).not.toBe(false);
    }
    // two policies sent together hold only where the host keeps both
    expect(match("/media/eyJvIjoicCJ9.c2lnbmF0dXJl/cover.webp")).toBe(false);
  });

  it("let no other site frame a page, move its links, run a plugin or take a form", () => {
    const sent = Object.fromEntries(SECURITY_HEADERS.map(({ key, value }) => [key.toLowerCase(), value]));
    const policy = Object.fromEntries(
      sent["content-security-policy"].split(";").map((directive) => {
        const [name, ...values] = directive.trim().split(/\s+/);
        return [name, values.join(" ")];
      }),
    );
    expect(policy).toEqual({ "frame-ancestors": "'none'", "base-uri": "'self'", "object-src": "'none'", "form-action": "'self'" });
    expect(sent["x-frame-options"]).toBe("DENY");
    expect(sent["x-content-type-options"]).toBe("nosniff");
    expect(sent["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    // nothing the site's films, Ko-fi's panel or Bandcamp's player are allowed is taken away
    expect(sent["permissions-policy"]).not.toMatch(/autoplay|fullscreen|encrypted-media|picture-in-picture|payment/);
  });
});

describe("the redirects for moved and doubled addresses", () => {
  const rules = async () => config.redirects!();

  it("send /support to the sponsor page for good, as it was renamed for good", async () => {
    expect(await rules()).toContainEqual({ source: "/support", destination: "/sponsor", permanent: true });
  });

  it("give each page one address: a slash on the end leads, for good, to the page without it", async () => {
    // Next's own matcher, as the redirects are matched (strict: the slash is not optional)
    const { getPathMatch } = await import("next/dist/shared/lib/router/utils/path-match");
    const rule = (await rules()).find(({ destination }) => destination === "/:path")!;
    expect(rule.permanent).toBe(true);
    const match = getPathMatch(rule.source, { strict: true, removeUnnamedParams: true });
    expect(match("/about/")).toEqual({ path: "about" });
    expect(match("/field-notes/tag/design/")).toEqual({ path: "field-notes/tag/design" });
    expect(match("/llms.txt/")).toEqual({ path: "llms.txt" });
    // the page itself, and the home page, are left alone
    expect(match("/about")).toBe(false);
    expect(match("/")).toBe(false);
    // PostHog's paths need their slash (skipTrailingSlashRedirect), and the API's are left as they are
    expect(match("/ingest/e/")).toBe(false);
    expect(match("/ingest/flags/")).toBe(false);
    expect(match("/api/revalidate/")).toBe(false);
    expect(config.skipTrailingSlashRedirect).toBe(true);
  });

  it("give the home page one address: /index, which Next answers with the home page, leads to / for good", async () => {
    expect(await rules()).toContainEqual({ source: "/index", destination: "/", permanent: true });
  });
});

/** Where /ingest sends `asked` (the address PostHog is sent, path and all),
 *  or null when no rule passes it on and it is the site's own 404. */
async function proxied(asked: string): Promise<string | null> {
  const { prepareDestination } = await import("next/dist/shared/lib/router/utils/prepare-destination");
  for (const { source, destination } of await config.rewrites!() as { source: string; destination: string }[]) {
    const params = (await matcher(source))(asked);
    if (!params) continue;
    const { parsedDestination: to } = prepareDestination({ appendParamsToQuery: false, destination, params, query: {} });
    return `${to.protocol}//${to.hostname}${to.port ? `:${to.port}` : ""}${to.pathname}`;
  }
  return null;
}

/** The source of a call's first argument, from `from` to the comma or
 *  bracket that ends it, strings and templates read whole. */
function argumentAt(code: string, from: number): string {
  let depth = 0;
  for (let i = from; i < code.length; i++) {
    const c = code[i];
    if (c === '"' || c === "'" || c === "`") i = stringEnd(code, i);
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) {
      if (depth === 0) return code.slice(from, i);
      depth--;
    } else if (c === "," && depth === 0) return code.slice(from, i);
  }
  return code.slice(from);
}

/** Where the string or template opening at `at` closes. */
function stringEnd(code: string, at: number): number {
  const quote = code[at];
  for (let i = at + 1; i < code.length; i++) {
    if (code[i] === "\\") i++;
    else if (quote === "`" && code[i] === "$" && code[i + 1] === "{") {
      let depth = 1;
      for (i += 2; i < code.length && depth; i++) {
        if (code[i] === '"' || code[i] === "'" || code[i] === "`") i = stringEnd(code, i);
        else if (code[i] === "{") depth++;
        else if (code[i] === "}") depth--;
      }
      i--;
    } else if (code[i] === quote) return i;
  }
  return code.length;
}

/** An argument's top-level parts, split at `+`. */
function partsOf(argument: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < argument.length; i++) {
    const c = argument[i];
    if (c === '"' || c === "'" || c === "`") i = stringEnd(argument, i);
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === "+" && depth === 0) {
      parts.push(argument.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...parts, argument.slice(start).trim()];
}

/** A value for code the path is built from: the project's key where the
 *  code reads a token, an id or a name anywhere else. */
const sampleFor = (expression: string) => (/token/i.test(expression) ? POSTHOG_KEY : "x1");

/**
 * The path an argument names, as a page would ask for it: its strings as
 * written, what is worked out filled in (`sampleFor`), and no query. None
 * when no part of it is written in the code (a path PostHog's remote config
 * gives, asserted by name below).
 */
function pathOf(argument: string): string | undefined {
  const parts = partsOf(argument);
  if (!parts.some((part) => /^["'`]/.test(part))) return undefined;
  const path = parts
    .map((part) => {
      if (/^["']/.test(part)) return part.slice(1, -1);
      if (part.startsWith("`")) return part.slice(1, -1).replace(/\$\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, expression: string) => sampleFor(expression));
      return sampleFor(part);
    })
    .join("");
  return path.startsWith("/") ? path.split(/[?#]/)[0] : undefined;
}

/** Every path the installed posthog-js asks its hosts for, by which host:
 *  "api" (what it records, flags, surveys, chat) or "assets" (its scripts
 *  and the project's remote config). Its lazily loaded parts too, which
 *  PostHog serves from its CDN at the same version. */
function pathsPostHogAsks(): { host: "api" | "assets"; path: string }[] {
  const dist = path.join(__dirname, "node_modules/posthog-js/dist");
  const found = new Map<string, { host: "api" | "assets"; path: string }>();
  for (const file of readdirSync(dist).filter((name) => /\.(m?js)$/.test(name))) {
    const code = readFileSync(path.join(dist, file), "utf8");
    for (const call of code.matchAll(/endpointFor\(\s*["'](api|assets)["']\s*,|sendRequest\(/g)) {
      const asked = pathOf(argumentAt(code, call.index + call[0].length));
      const host = call[1] === "assets" ? "assets" : "api";
      if (asked) found.set(`${host} ${asked}`, { host, path: asked });
    }
  }
  return [...found.values()];
}

describe("the /ingest proxy to PostHog", () => {
  const ORIGIN = { api: POSTHOG_INGEST_ORIGIN, assets: POSTHOG_ASSETS_ORIGIN };

  it("passes on every path the installed posthog-js asks for, to the host it asks, path and trailing slash as they are", async () => {
    const asked = pathsPostHogAsks();
    // the reading found what posthog-js is known to ask for, so an empty
    // or broken reading cannot pass
    for (const known of ["/flags/", "/api/surveys/", "/i/v1/logs", `/array/${POSTHOG_KEY}/config`, `/array/${POSTHOG_KEY}/config.js`, "/static/x1/x1.js"]) {
      expect(asked.map((a) => a.path), known).toContain(known);
    }
    for (const { host, path: wanted } of asked) {
      expect(await proxied(`/ingest${wanted}`), `${host} ${wanted}`).toBe(`${ORIGIN[host]}${wanted}`);
    }
  });

  it("passes on what PostHog's remote config chooses: events, recordings and the SDK's own default", async () => {
    const sdk = readFileSync(path.join(__dirname, "node_modules/posthog-js/dist/module.mjs"), "utf8");
    const fallback = /analyticsDefaultEndpoint\s*=\s*"([^"]+)"/.exec(sdk)?.[1];
    expect(fallback).toBeDefined();
    // the project's remote config says /i/v0/e/ for events and /s/ for recordings
    for (const wanted of [fallback!, "/e/", "/i/v0/e/", "/s/", "/e", "/flags/"]) {
      expect(await proxied(`/ingest${wanted}`), wanted).toBe(`${POSTHOG_INGEST_ORIGIN}${wanted}`);
    }
  });

  it("passes on nothing else: not PostHog's private API, not another project's scripts, not a path that climbs out", async () => {
    for (const asked of [
      "/ingest",
      "/ingest/",
      "/ingest/login",
      "/ingest/api/users/@me/",
      "/ingest/api/projects/@current/",
      "/ingest/api/organizations/",
      "/ingest/shared/abc",
      "/ingest/array/phc_someoneelse0000000000000000000000000000000/config.js",
      `/ingest/array/${POSTHOG_KEY}/../phc_someoneelse/config.js`,
      `/ingest/array/${POSTHOG_KEY}/array.js`,
      `/ingest/static/../array/phc_someoneelse/config.js`,
      "/ingest/static/",
      "/ingest/static/.env",
      "/ingest/e/../api/users/@me/",
      "/ingest/e/../api/projects/",
      "/ingest/i/v0/../../api/organizations/",
      "/ingest/flags/../api/personal_api_keys/",
      "/ingest/static/1.455.4/../../array/phc_someoneelse/config.js",
      "/ingest/e/..%2Fapi/users/@me/",
      "/ingest/e/%2e%2e/api/users/@me/",
      "/ingest/flagsx/",
      "/ingest/api/surveysx/",
    ]) {
      expect(await proxied(asked), asked).toBeNull();
    }
  });
});
