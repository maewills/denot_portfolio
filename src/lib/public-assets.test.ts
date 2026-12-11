// @vitest-environment node
/**
 * Every picture, sound or font the site's code names by path is really
 * there. A file in public/ is only safe to delete when nothing names it, and
 * a component that names a missing file shows a broken image and fails no
 * other test. This test reads the code itself, so a path written straight
 * into a component (`src="/slide-sign.png"`) is held to the same rule as
 * the data files, which their own tests check (illustrations, scene, site).
 *
 * It reads the strings in the TypeScript (comments are not read) and every
 * url() in the CSS. A path built from a template (`/leaf ${i}.png`) is left
 * to the test of the data that builds it.
 *
 * The other way round: every file in public/ is named by something, a string,
 * a url() or a template that can build its path, in the site or its scripts.
 * A file nothing names is dead weight shipped with every deploy.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");
const SRC = path.join(ROOT, "src");
const PUBLIC = path.join(ROOT, "public");
const APP = path.join(SRC, "app");

/** What a browser fetches as a file: pictures, sound, video, fonts, documents. */
const ASSET = /^\/[^?#]*\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp3|mp4|webm|woff2?|pdf)(?:[?#].*)?$/i;

/** Next serves these from src/app itself (favicon.ico, icon.png, apple-icon.png…). */
const APP_ICON = /^\/(?:favicon\.ico|icon\d*\.\w+|apple-icon\d*\.\w+)$/;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const isCode = (file: string) => /\.(?:ts|tsx|mts)$/.test(file) && !/\.test\.tsx?$/.test(file) && !file.endsWith(".d.ts");
const isCss = (file: string) => file.endsWith(".css");

/** The asset paths a TypeScript file names, with where. */
function pathsInCode(source: string, name: string): { path: string; at: string }[] {
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, name.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: { path: string; at: string }[] = [];
  const visit = (node: ts.Node) => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && ASSET.test(node.text)) {
      found.push({ path: node.text, at: `${name}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/** The asset paths a stylesheet names in url(), with where. Comments are not read. */
function pathsInCss(source: string, name: string): { path: string; at: string }[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
  return code.split("\n").flatMap((line, i) =>
    [...line.matchAll(/url\(\s*(["']?)([^"')]+)\1\s*\)/g)]
      .map((m) => m[2].trim())
      .filter((p) => ASSET.test(p))
      .map((p) => ({ path: p, at: `${name}:${i + 1}` })),
  );
}

/** A folder under src/app whose route handler serves what is asked of it (/media/…). */
const servedByRoute = (first: string) => {
  const dir = path.join(APP, first);
  return existsSync(dir) && statSync(dir).isDirectory() && walk(dir).some((f) => /\/route\.(?:ts|tsx)$/.test(f));
};

/** Whether the site can serve a path the code names. */
function served(asset: string): boolean {
  const clean = decodeURI(asset.replace(/[?#].*$/, ""));
  if (existsSync(path.join(PUBLIC, clean))) return true;
  if (APP_ICON.test(clean) && existsSync(path.join(APP, clean))) return true;
  const first = clean.split("/")[1];
  return !existsSync(path.join(PUBLIC, first)) && servedByRoute(first);
}

const files = walk(SRC).filter((f) => isCode(f) || isCss(f));
const named = files.flatMap((file) => {
  const name = path.relative(ROOT, file);
  const source = readFileSync(file, "utf8");
  return isCss(file) ? pathsInCss(source, name) : pathsInCode(source, name);
});

const SCRIPTS = path.join(ROOT, "scripts");

/** A template that builds a path in public/ (`/leaf ${i}.png`), as a pattern: each ${} stands for anything. */
function templatePattern(node: ts.TemplateExpression): RegExp | undefined {
  if (!/^\/[^/]/.test(node.head.text)) return undefined;
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${[node.head.text, ...node.templateSpans.map((span) => span.literal.text)].map(escape).join(".+")}$`);
}

/** Every string, url() and path-building template in a file: what it could name. */
function namesIn(source: string, name: string): { strings: string[]; patterns: RegExp[] } {
  if (isCss(name)) return { strings: pathsInCss(source, name).map((n) => n.path), patterns: [] };
  const file = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, name.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const strings: string[] = [];
  const patterns: RegExp[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) strings.push(node.text);
    if (ts.isTemplateExpression(node)) {
      const pattern = templatePattern(node);
      if (pattern) patterns.push(pattern);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return { strings, patterns };
}

/** The files in public/ (as served paths) that nothing in the site or its scripts names. */
function unnamed(publicFiles: string[], names: { strings: string[]; patterns: RegExp[] }): string[] {
  const decode = (text: string) => { try { return decodeURI(text); } catch { return text; } };
  const strings = names.strings.map((text) => decode(text.replace(/[?#].*$/, "")));
  return publicFiles.filter((file) => !strings.some((text) => text === file || text.endsWith(file)) && !names.patterns.some((p) => p.test(file)));
}

describe("the files the code names", () => {
  it("are read from the whole site, the components and the stylesheets", () => {
    const at = (p: string) => named.filter((n) => n.path === p).map((n) => n.at.replace(/:\d+$/, ""));
    expect(at("/slider/sign.webp")).toContain("src/components/home/BeforeAfterSlider.tsx");
    expect(at("/scenes/moon.webp")).toContain("src/app/seasons.css");
    expect(named.length).toBeGreaterThan(50);
  });

  it("are found in strings and url(), and not in comments or templates", () => {
    const code = [
      `/** e.g. "/in-a-comment.png" */`,
      `// "/also-a-comment.png"`,
      `export const A = ({ n }) => <img src="/cat 1.png" alt={t("a.b")} />;`,
      "export const B = `/leaf ${n}.png`;",
      `export const C = { src: '/work/x.jpg', href: "/work", page: "/about" };`,
    ].join("\n");
    expect(pathsInCode(code, "a.tsx")).toEqual([
      { path: "/cat 1.png", at: "a.tsx:3" },
      { path: "/work/x.jpg", at: "a.tsx:5" },
    ]);
    const css = [`/* url("/in-a-comment.png") */`, `.a { background: url("/moon.png") center; }`, `.b { mask: url(/bat%201.png), url('#clip'); }`].join("\n");
    expect(pathsInCss(css, "a.css")).toEqual([
      { path: "/moon.png", at: "a.css:2" },
      { path: "/bat%201.png", at: "a.css:3" },
    ]);
  });

  it("are served from public/, the app's own icons, or a route", () => {
    expect(served("/slider/sign.webp")).toBe(true);
    expect(served("/seasons/autumn/pile-main.webp")).toBe(true);
    expect(served("/favicon.ico")).toBe(true);
    expect(served("/media/anything.webp")).toBe(true);
    expect(served("/pointer.png")).toBe(false);
    expect(served("/pointer flipped.png")).toBe(false);
    expect(served("/work/nothing-here.jpg")).toBe(false);
  });

  it("are all there", () => {
    expect(named.filter((n) => !served(n.path)).map((n) => `${n.path} (${n.at})`)).toEqual([]);
  });
});

describe("the files in public/", () => {
  it("count a file named by a string, a url() or a template that builds its path", () => {
    const names = namesIn(["const a = \"/cat 1.png\";", "const b = `/leaf ${n}.png`;", "const c = `${base}/x.png`;", "const d = 'public/brand/og.png';"].join("\n"), "a.ts");
    expect(unnamed(["/cat 1.png", "/leaf 7.png", "/brand/og.png", "/x.png", "/cat 2.png"], names)).toEqual(["/x.png", "/cat 2.png"]);
    expect(unnamed(["/bat 1.png"], namesIn(`.a { mask: url("/bat%201.png"); }`, "a.css"))).toEqual([]);
  });

  it("each sit in a folder named for what they are for, named in lower case with hyphens", () => {
    // a file at the root, or one with a space in its name, is one nobody filed;
    // an address with a space in it has to be written %20 wherever it is named
    const publicFiles = walk(PUBLIC).map((file) => path.relative(PUBLIC, file).split(path.sep).join("/"));
    expect(publicFiles.filter((file) => !file.includes("/"))).toEqual([]);
    expect(publicFiles.filter((file) => !/^[a-z0-9-]+(\/[a-z0-9-]+)*\/[a-z0-9-]+(\.[a-z0-9]+)+$/.test(file))).toEqual([]);
  });

  it("are each named by the site or its scripts", () => {
    const sources = [...walk(SRC), ...walk(SCRIPTS)].filter((f) => isCode(f) || isCss(f));
    const all = sources.map((file) => namesIn(readFileSync(file, "utf8"), path.relative(ROOT, file)));
    const names = { strings: all.flatMap((n) => n.strings), patterns: all.flatMap((n) => n.patterns) };
    const publicFiles = walk(PUBLIC).map((file) => `/${path.relative(PUBLIC, file).split(path.sep).join("/")}`);
    expect(unnamed(publicFiles, names)).toEqual([]);
  });
});
