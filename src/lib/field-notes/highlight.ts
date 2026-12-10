import { createHighlighterCore, type HighlighterCore, type ThemeRegistrationRaw } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

import { orElse } from "@/lib/notion/next-signal";
import { madeHere, type Markup } from "@/lib/html/markup";
import { logFor } from "@/lib/log/log";

/**
 * Code in a note, highlighted on the server by shiki for the Notion code
 * block (src/components/field-notes/blocks/CodeBlock.tsx): the colours arrive as
 * inline styles in the HTML, so no script and no stylesheet reach the reader.
 * Grammars load only when a note uses one, and the regular expressions run on
 * shiki's JavaScript engine, so nothing needs WebAssembly.
 * One theme, in the site's own inks.
 */

/** Notion's language names → shiki's, for the languages bundled. */
const ALIASES: Record<string, string> = {
  "plain text": "text",
  shell: "bash",
  "c++": "cpp",
  "c#": "csharp",
  markup: "html",
  "java/c/c++/c#": "java",
  js: "javascript",
  ts: "typescript",
};

const LANGS: Record<string, () => Promise<unknown>> = {
  bash: () => import("shiki/langs/bash.mjs"),
  c: () => import("shiki/langs/c.mjs"),
  cpp: () => import("shiki/langs/cpp.mjs"),
  csharp: () => import("shiki/langs/csharp.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  docker: () => import("shiki/langs/docker.mjs"),
  go: () => import("shiki/langs/go.mjs"),
  graphql: () => import("shiki/langs/graphql.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  java: () => import("shiki/langs/java.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  kotlin: () => import("shiki/langs/kotlin.mjs"),
  makefile: () => import("shiki/langs/makefile.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  php: () => import("shiki/langs/php.mjs"),
  powershell: () => import("shiki/langs/powershell.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  ruby: () => import("shiki/langs/ruby.mjs"),
  rust: () => import("shiki/langs/rust.mjs"),
  scss: () => import("shiki/langs/scss.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  swift: () => import("shiki/langs/swift.mjs"),
  toml: () => import("shiki/langs/toml.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  xml: () => import("shiki/langs/xml.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
};

/** The languages highlighted; any other is shown as plain code. */
export const BUNDLED_LANGUAGES = Object.keys(LANGS);

/** The code block's ground: `.fn-code` in globals.css. */
export const CODE_GROUND = "#efe0bb";

/**
 * The site's inks on the code block's ground, each at least 5:1 (AA for body
 * text with room to spare; src/lib/field-notes/highlight.test.ts checks):
 * ink words, ash-brown comments, aubergine keywords, blood-red functions,
 * olive strings, pumpkin-rust numbers and teal types.
 */
export const FIELD_NOTES_CODE: ThemeRegistrationRaw = {
  name: "field-notes",
  type: "light",
  colors: { "editor.foreground": "#1a0f02", "editor.background": CODE_GROUND },
  settings: [
    { settings: { foreground: "#1a0f02", background: CODE_GROUND } },
    { scope: ["comment", "punctuation.definition.comment", "string.comment"], settings: { foreground: "#6b4f2c", fontStyle: "italic" } },
    {
      scope: ["keyword", "storage", "storage.type", "storage.modifier", "keyword.operator.new", "keyword.control", "variable.language"],
      settings: { foreground: "#5a2d86" },
    },
    { scope: ["string", "string.quoted", "string.template", "constant.other.symbol", "markup.inline.raw"], settings: { foreground: "#3f4a14" } },
    { scope: ["constant.numeric", "constant.language", "constant.character", "support.constant"], settings: { foreground: "#8a3a05" } },
    { scope: ["entity.name.function", "support.function", "meta.function-call"], settings: { foreground: "#8b1515" } },
    { scope: ["entity.name.type", "entity.name.class", "support.type", "support.class", "entity.other.inherited-class"], settings: { foreground: "#0f5257" } },
    { scope: ["entity.name.tag", "markup.heading", "entity.other.attribute-name"], settings: { foreground: "#8b1515" } },
    { scope: ["markup.deleted"], settings: { foreground: "#8b1515" } },
    { scope: ["markup.inserted"], settings: { foreground: "#3f4a14" } },
    { scope: ["markup.bold"], settings: { fontStyle: "bold" } },
    { scope: ["markup.italic"], settings: { fontStyle: "italic" } },
  ],
};

/**
 * The code block's paper, its ink and its comments as their season tokens
 * (src/app/season-tokens.css), so code takes the visitor's season like the
 * rest of the page; in autumn each is the hex above, exactly. The syntax
 * colours stay as they are in every season, so they stay apart. shiki swaps
 * them as it colours the code, so the code's own text (a hex in a stylesheet,
 * say) is never touched.
 */
export const SEASONED_CODE: Record<string, string> = {
  "#efe0bb": "var(--k-efe0bb)",
  "#1a0f02": "var(--k-1a0f02)",
  "#6b4f2c": "var(--k-6b4f2c)",
};

/**
 * How long shiki may take over one line before it gives up and leaves the
 * rest of the line uncoloured, without a word. Its own default is half a
 * second, which a busy build machine can spend on a block's first line alone
 * (the grammar's patterns are compiled as it first meets them), so a note's
 * code came out plain. Five seconds is far more than a real line needs, and
 * still stops a grammar that never finishes.
 */
export const TOKENIZE_TIME_LIMIT = 5_000

let highlighter: Promise<HighlighterCore> | null = null
const loaded = new Set<string>()
let highlighter: Promise<HighlighterCore> | null = null;
const loaded = new Set<string>();

function getHighlighter(): Promise<HighlighterCore> {
  // a start that fails is not kept: the next note's code asks afresh
  highlighter ??= createHighlighterCore({ themes: [FIELD_NOTES_CODE], langs: [], engine: createJavaScriptRegexEngine() }).catch((error: unknown) => {
    highlighter = null;
    throw error;
  });
  return highlighter;
}

/** shiki's name for one of Notion's languages. */
export const languageFor = (language: string): string => ALIASES[language.toLowerCase()] ?? language.toLowerCase();

/** The code as highlighted HTML, or null to fall back to plain text. */
export async function highlight(code: string, language: string): Promise<Markup | null> {
  const lang = languageFor(language);
  const load = LANGS[lang];
  if (!load) return null;
  const draw = async () => {
    const h = await getHighlighter();
    if (!loaded.has(lang)) {
      await h.loadLanguage((await load()) as Parameters<HighlighterCore["loadLanguage"]>[0]);
      loaded.add(lang);
    }
    return h.codeToHtml(code, { lang, theme: "field-notes", colorReplacements: SEASONED_CODE, tokenizeTimeLimit: TOKENIZE_TIME_LIMIT })
  } catch (error) {
    console.warn(`[field-notes] could not highlight ${language}:`, error instanceof Error ? error.message : error)
    return null
  }
    // Shiki escapes the code it is given
    return madeHere(h.codeToHtml(code, { lang, theme: "field-notes", colorReplacements: SEASONED_CODE }));
  };
  return orElse<Markup | null>(draw, null, logFor("field-notes"), `could not highlight ${language}`);
}
