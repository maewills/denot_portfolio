/**
 * Notion's text colours as the site's classes (`n-c-red`, `n-bg-red`, written
 * out in globals.css's Field Notes section in the site's own inks). One list
 * for a note's blocks and its tags, so a colour looks the same wherever it is
 * used. Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/notion-colors.ts).
 *
 * Tailwind v4 keeps only classes it finds written in the code, and a class
 * made from Notion's data is never written, so these are plain CSS rather
 * than utilities. src/lib/field-notes/styles.test.ts checks every one is in
 * the stylesheet.
 *
 * Its one import is Notion's list of colours, plain data, so client
 * components and tests still load it as it is.
 */
import { NOTION_COLORS, type NotionColor } from "@/lib/notion/types";

/** Notion's colours that draw as something: all but its default. */
const COLORS: ReadonlySet<string> = new Set(NOTION_COLORS.filter((c) => c !== "default"));

/** Every colour class built from Notion's data at runtime. */
export const NOTION_COLOR_CLASSES: readonly string[] = [
  ...[...COLORS].flatMap((c) => [`n-c-${c}`, `n-bg-${c}`, `n-tag-${c}`]),
  "n-tag-default",
];

/** Notion's colour name ("red", "red_background") as the site's class, or
 *  "" for the default and anything unknown. */
export function colorClass(color: string | undefined): string {
  if (!color || color === "default") return "";
  if (color.endsWith("_background")) {
    const base = color.slice(0, -"_background".length);
    return COLORS.has(base) ? `n-bg-${base}` : "";
  }
  return COLORS.has(color) ? `n-c-${color}` : "";
}

/** The class a coloured run of words takes: a highlight gets a little room
 *  round the words, as Notion draws it. */
export const colorRunClass = (cls: string): string => (cls.startsWith("n-bg") ? `${cls} n-bg-run` : cls);

/** A tag's class, by its Notion colour. */
export const tagClass = (color: NotionColor): string => (COLORS.has(color) ? `n-tag-${color}` : "n-tag-default");
