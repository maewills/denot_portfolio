// @vitest-environment node
/**
 * Every word a reader sees comes from a Site Copy slot. These checks read the
 * site's own source, the files a page actually loads (followed from
 * src/app's pages, layouts and routes), so a component added later is held
 * to the same rule without anyone listing it here.
 *
 * - Every slot key the code names is in the registry, and every word in the
 *   registry is drawn somewhere: a typo in a key, or a slot nobody uses any
 *   more, fails here.
 * - No words are written straight into what renders: JSX text, the
 *   attributes a reader or a screen reader meets (alt, aria-label, title…),
 *   or the words of metadata. Ornaments, arrows and numbers are not words.
 * - The words made from data files (the book's projects) rebuild those
 *   files exactly, so moving them into slots changed nothing.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

import { projects } from "@/lib/site/projects";
import { blockLabels } from "@/components/field-notes/blocks/context";
import { pagesCopyDefaults } from "./pages-copy";
import { projectCopyDefaults, projectsWithWords } from "./projects";
import { DEFAULT_COPY } from "./site-copy";
import { makeT, type Words } from "./words";

const ROOT = resolve(__dirname, "../../..");
const SRC = join(ROOT, "src");

/** The registry itself names every key; it is what the code is checked against. */
const REGISTRY = join(SRC, "lib/copy/site-copy.ts");

/** Files whose dotted names are not slots: the code highlighter's TextMate
 *  scopes (`meta.function-call`). */
const NOT_SLOTS = new Set([join(SRC, "lib/field-notes/highlight.ts")]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const isSource = (path: string) => /\.(ts|tsx)$/.test(path) && !/\.test\.(ts|tsx)$/.test(path) && !path.endsWith(".d.ts");

/** What Next loads as a page or a route. */
const ENTRY = /\/(page|layout|route|sitemap|robots|not-found|error|global-error|template|loading)\.(ts|tsx)$/;

function resolveImport(from: string, spec: string): string | undefined {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? resolve(dirname(from), spec) : undefined;
  if (!base) return undefined;
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (existsSync(candidate) && statSync(candidate).isFile() && isSource(candidate)) return candidate;
  }
  return undefined;
}

const parsed = new Map<string, ts.SourceFile>();
function parse(path: string): ts.SourceFile {
  let file = parsed.get(path);
  if (!file) {
    file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, path.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    parsed.set(path, file);
  }
  return file;
}

/** Every source file a page or route loads, followed through its imports. */
function reachable(): string[] {
  const seen = new Set<string>();
  const queue = walk(join(SRC, "app")).filter((p) => isSource(p) && ENTRY.test(p));
  while (queue.length) {
    const path = queue.pop() as string;
    if (seen.has(path)) continue;
    seen.add(path);
    const visit = (node: ts.Node) => {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
        const target = resolveImport(path, node.moduleSpecifier.text);
        if (target) queue.push(target);
      }
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) {
        const target = resolveImport(path, node.arguments[0].text);
        if (target) queue.push(target);
      }
      ts.forEachChild(node, visit);
    };
    visit(parse(path));
  }
  return [...seen].sort();
}

const FILES = reachable();
const rel = (path: string) => relative(ROOT, path);

const AREAS = ["nav", "hero", "ex", "intro", "work", "book", "study", "about", "xd", "footer", "cookie", "meta", "jsonld", "privacy", "terms", "legal", "notfound", "error", "field-notes", "profile", "follow", "cv", "portfolio", "art", "links", "support"];
const KEY_LIKE = new RegExp(`^(${AREAS.join("|")})\\.[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)*$`);
const KEY_START = new RegExp(`^(${AREAS.join("|")})\\.`);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The slot keys the code names: whole keys, and keys built in a template
 *  (`meta.${page}.title`), as a pattern. */
function keysInCode() {
  const literals: { key: string; at: string }[] = [];
  const patterns: { pattern: RegExp; source: string; at: string }[] = [];
  for (const path of FILES) {
    if (path === REGISTRY || NOT_SLOTS.has(path)) continue;
    const file = parse(path);
    const at = (node: ts.Node) => `${rel(path)}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
    const visit = (node: ts.Node) => {
      if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && KEY_LIKE.test(node.text)) literals.push({ key: node.text, at: at(node) });
      if (ts.isTemplateExpression(node) && KEY_START.test(node.head.text)) {
        const source = [node.head.text, ...node.templateSpans.map((s) => `\${…}${s.literal.text}`)].join("");
        const pattern = new RegExp(`^${[escape(node.head.text), ...node.templateSpans.map((s) => `[^]+?${escape(s.literal.text)}`)].join("")}$`);
        patterns.push({ pattern, source, at: at(node) });
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return { literals, patterns };
}

describe("the slot keys in the code", () => {
  const { literals, patterns } = keysInCode();
  const keys = Object.keys(DEFAULT_COPY);

  it("follow the pages to the components they draw", () => {
    const names = FILES.map(rel);
    for (const file of ["src/components/home/Hero.tsx", "src/components/folio/Folio.tsx", "src/components/case-study/CaseStudyContent.tsx", "src/components/field-notes/FieldNoteCard.tsx", "src/app/privacy/page.tsx"]) {
      expect(names).toContain(file);
    }
  });

  it("are all in the registry, as a slot or as a list whose first item is one", () => {
    const named = (key: string) => key in DEFAULT_COPY || `${key}.1` in DEFAULT_COPY;
    const missing = literals.filter(({ key }) => !named(key)).map(({ key, at }) => `${key} (${at})`);
    expect(missing).toEqual([]);
  });

  it("built from a template each name at least one slot", () => {
    const empty = patterns.filter(({ pattern }) => !keys.some((k) => pattern.test(k))).map(({ source, at }) => `${source} (${at})`);
    expect(empty).toEqual([]);
  });

  it("use every word the registry holds", () => {
    const made = new Set([...Object.keys(projectCopyDefaults()), ...Object.keys(pagesCopyDefaults())]);
    const named = new Set(literals.map((l) => l.key));
    // a list named whole (`itemsOf(t, "privacy.use", 0)`) uses each of its items
    const used = (k: string) => named.has(k) || named.has(k.replace(/\.\d+$/, ""));
    const unused = keys.filter((k) => !made.has(k) && !used(k) && !patterns.some(({ pattern }) => pattern.test(k)));
    expect(unused).toEqual([]);
  });

  it("include the renderer's labels, one slot each", () => {
    const labels = blockLabels(makeT(DEFAULT_COPY));
    expect(Object.entries(labels).filter(([, words]) => !words)).toEqual([]);
  });
});

/** What may be written in code: no letters (ornaments, arrows, numbers, emoji). */
const isWords = (text: string) => /\p{L}/u.test(text.replace(/&[a-z]+;/g, ""));

/** The attributes a reader, or a screen reader, meets. */
const READER_ATTRIBUTES = new Set(["alt", "title", "placeholder", "label", "summary", "aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "aria-placeholder"]);

/** The properties whose strings are words someone reads: a page's metadata,
 *  a link's label, a card's heading. */
const READER_PROPERTIES = new Set(["title", "description", "siteName", "alt", "label", "heading", "caption", "placeholder", "ariaLabel", "creator", "publisher", "jobTitle", "alternateName", "summary"]);

/** Strings in an expression that render as they are: the expression itself,
 *  or either side of a choice (`a ? "x" : "y"`, `a ?? "x"`, `a || "x"`). */
function renderedStrings(node: ts.Expression): ts.Node[] {
  if (ts.isParenthesizedExpression(node)) return renderedStrings(node.expression);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node];
  if (ts.isTemplateExpression(node)) return [node.head, ...node.templateSpans.map((s) => s.literal)];
  if (ts.isConditionalExpression(node)) return [...renderedStrings(node.whenTrue), ...renderedStrings(node.whenFalse)];
  if (ts.isBinaryExpression(node) && [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.PlusToken].includes(node.operatorToken.kind)) {
    return [...renderedStrings(node.left), ...renderedStrings(node.right)];
  }
  return [];
}

const textOf = (node: ts.Node) => (ts.isJsxText(node) ? node.getText() : (node as ts.LiteralLikeNode).text);

/** Words written straight into what a page renders. */
function strayWordsIn(file: ts.SourceFile, name: string): string[] {
  const found: string[] = [];
  const report = (node: ts.Node, what: string) => {
    const text = textOf(node).replace(/\s+/g, " ").trim();
    if (isWords(text)) found.push(`${name}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${what} ${JSON.stringify(text)}`);
  };
  const visit = (node: ts.Node) => {
    // a <style> element's text is CSS
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "style") return;
    if (ts.isJsxText(node)) report(node, "text");
    if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) {
      for (const s of renderedStrings(node.expression)) report(s, "text");
    }
    if (ts.isJsxAttribute(node) && READER_ATTRIBUTES.has(node.name.getText()) && node.initializer) {
      const value = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      if (value) for (const s of renderedStrings(value)) report(s, node.name.getText());
    }
    if (ts.isPropertyAssignment(node) && READER_PROPERTIES.has(node.name.getText().replace(/^["']|["']$/g, ""))) {
      for (const s of renderedStrings(node.initializer)) report(s, node.name.getText());
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

const strayWords = (): string[] => FILES.filter((p) => p !== REGISTRY).flatMap((path) => strayWordsIn(parse(path), rel(path)));

/**
 * Words that stay in code, each for a reason. Keep this short: anything a
 * reader sees belongs in Notion.
 */
const ALLOWED: RegExp[] = [
  // the cookies' own names, as the browser stores them, set in a <code> inside privacy's sentences
  /^src\/app\/privacy\/page\.tsx:\d+ text "(ph_&lt;id&gt;_posthog|_ga|_ga_&lt;id&gt;)"$/,
  // Notion's property names, which the site reads by name (PROPS)
  /^src\/lib\/notion\/rows\.ts:\d+ \w+ "[A-Z][\w ]*"$/,
  // the site's facts are each slot's fallback: the case studies (projectCopyDefaults) and the pages
  // about Megan (pagesCopyDefaults; lib/seo/site.test.ts checks they rebuild exactly)
  /^src\/lib\/site\/(projects|person|cv|portfolio|art|links)\.ts:/,
  // the unlisted style sample stands in for a note, and a note's words are written in Notion, not in Site Copy
  /^src\/lib\/field-notes\/style-sample\.ts:\d+ /,
];

describe("the words on the site", () => {
  it("are caught when written into JSX, a reader's attribute or metadata, and ornaments are not", () => {
    const snippet = ts.createSourceFile(
      "snippet.tsx",
      `export const A = ({ t, x, open }) => (
        <section aria-label="Selected work" title={open ? t("a.b") : "Closed"}>
          <h2>✦ {t("work.title")} ✦</h2>
          <p>Written in code</p>
          <span>{x ?? "Field Note"}</span>
          <i>← {1 + 2} →</i>
          <img alt={\`\${t("a.b")} picture\`} className="Not words" />
          <style>{\`.a { content: "fine" }\`}</style>
        </section>
      );
      export const metadata = { title: "Page title", openGraph: { siteName: t("meta.site.name") }, type: "website" };`,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    expect(strayWordsIn(snippet, "snippet.tsx").map((line) => line.replace(/^snippet\.tsx:\d+ /, ""))).toEqual([
      'aria-label "Selected work"',
      'title "Closed"',
      'text "Written in code"',
      'text "Field Note"',
      'alt "picture"',
      'title "Page title"',
    ]);
  });

  it("are never written straight into what renders", () => {
    expect(strayWords().filter((line) => !ALLOWED.some((a) => a.test(line)))).toEqual([]);
  });
});

describe("the words made from data files", () => {
  it("rebuild the Selected Work book's projects exactly", () => {
    const t = makeT(projectCopyDefaults() as Words);
    expect(projectsWithWords(t)).toEqual(projects);
  });

  it("follow Notion's words for a project, and keep what isn't words", () => {
    const words = { ...projectCopyDefaults(), "book.project.starboard.name": "Starboard, from Notion", "book.project.starboard.outcome.1": "" } as Words;
    const starboard = projectsWithWords(makeT(words)).find((p) => p.id === "starboard");
    const original = projects.find((p) => p.id === "starboard");
    expect(starboard?.name).toBe("Starboard, from Notion");
    expect(starboard?.outcomes).toEqual(original?.outcomes.slice(1));
    expect(starboard?.illustration).toBe(original?.illustration);
    expect(starboard?.approach).toBe(original?.approach);
    expect(starboard?.shots?.desktop?.src).toBe(original?.shots?.desktop?.src);
    expect(starboard?.proof).toEqual(original?.proof);
  });

  it("keep the work's own site's id while Notion's link goes to that site, and drop it when the link goes elsewhere", () => {
    const starboard = (words: Partial<Words>) => projectsWithWords(makeT({ ...projectCopyDefaults(), ...words } as Words)).find((p) => p.id === "starboard");
    expect(starboard({ "book.project.starboard.url": "https://www.starboardmanifest.com/app" })?.site?.graphId).toBe("https://www.starboardmanifest.com/#app");
    expect(starboard({ "book.project.starboard.url": "https://example.com/" })?.site).not.toHaveProperty("graphId");
  });
});
