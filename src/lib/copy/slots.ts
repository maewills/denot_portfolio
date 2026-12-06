/**
 * Site Copy slots: every word on denot.app is a row in the Notion database
 * (Kind = Site Copy, Title = the slot's key, Text = its words), the system
 * REPO THEM uses (github.com/maewills/repo-them-cms, lib/slots.ts), with a
 * softer rule for a missing row:
 *
 * - a **ticked** row with words: those words;
 * - an **unticked** row, or **no row**: the words in the code (DEFAULT_COPY,
 *   ./site-copy.ts), which are what the site said before Notion was connected,
 *   so the site can never go blank;
 * - a **ticked row left blank**: hidden, for the slots that can go without
 *   breaking the page (HIDEABLE); every other slot shows the code's words.
 *
 * The server resolves the words (`resolveCopy`) and hands each client
 * component only the slots it draws, already final. Client components read
 * them with ./words.ts, which carries no registry, so the browser never
 * downloads the defaults of slots it doesn't draw.
 */
import { DEFAULT_COPY, HIDEABLE } from "./site-copy";
import { makeT, type SlotKey, type T, type Words } from "./words";

export type { SlotKey, Words };

/** What Notion says, by slot: a ticked row's words ("" when left blank). An
 *  unticked row, or none, is absent. */
export type SiteCopy = Partial<Record<string, string>>;

/** Whether a key is `pattern` itself or, for one ending in a dot, starts with it. */
const matches = (key: string, pattern: string) => (pattern.endsWith(".") ? key.startsWith(pattern) : key === pattern);

/** Whether a slot may be hidden by a ticked row left blank. */
export const isHideable = (key: string): boolean => HIDEABLE.some((pattern: string) => matches(key, pattern));

/** A slot's words: Notion's, else the code's. */
export function copyText(copy: SiteCopy, key: SlotKey): string {
  const fallback = DEFAULT_COPY[key] ?? "";
  const value = copy[key];
  if (value === undefined) return fallback;
  if (value.trim() === "") return isHideable(key) ? "" : fallback;
  return value;
}

/** A reader over Site Copy: each slot's words by `copyText`. Every builder
 *  that writes from the copy alone (structured data, metadata, llms.txt,
 *  the share card) reads through one. */
export const copyReader =
  (copy: SiteCopy) =>
  (key: SlotKey): string =>
    copyText(copy, key);

/** Whether the code has words for a key: one of its slots. */
export const hasDefault = (key: string): key is SlotKey => Object.hasOwn(DEFAULT_COPY, key);

/** The final words of every slot whose key starts with one of `prefixes`
 *  (or is one of them), for a component to draw. */
export function resolveCopy(copy: SiteCopy, prefixes: readonly string[]): Words {
  const out: Words = {};
  const wanted = (key: string) => prefixes.some((prefix) => matches(key, prefix));
  for (const key of Object.keys(DEFAULT_COPY).filter(hasDefault)) {
    if (wanted(key)) out[key] = copyText(copy, key);
  }
  // a list Notion makes longer than the code's: its items past the code's last
  for (const key of Object.keys(copy)) {
    if (Object.hasOwn(out, key) || !wanted(key) || !extendsList(key)) continue;
    const value = copy[key]?.trim();
    if (value) out[key] = value;
  }
  return out;
}

/** A key with its list numbers set aside: `cv.job.#.summary.#`. */
const shapeOf = (key: string) => key.replace(/\.[1-9]\d*(?=\.|$)/g, ".#");

/** The shapes of every slot the code has, made when first asked for. */
let shapes: Set<string> | undefined;

/** Whether a slot is an item of one of the code's lists past its last item
 *  (`book.project.starboard.decision.4` when the code has three), or a field
 *  of one (`cv.job.6.title` when the code has five jobs): a Work row's body
 *  can make a list longer (src/lib/pages/work-words.ts, `bodyCopy`), and so can
 *  a Page row's (src/lib/pages/page-words.ts). The slot is one the code has
 *  for another item of the list: `cv.job.1.client` is one, as job 3 has a client. */
export function extendsList(key: string): key is SlotKey {
  if (hasDefault(key)) return false;
  const shape = shapeOf(key);
  if (shape === key) return false;
  shapes ??= new Set(Object.keys(DEFAULT_COPY).map(shapeOf));
  return shapes.has(shape);
}

/**
 * Every slot of a list past its `count`th item (`cv.job.4.title` and on, past
 * three jobs), each left blank: the code's, and any a Site Copy row adds
 * (`copy`, `extendsList`). A Work or Page row's body that gives a list whole
 * lays these under its own items (src/lib/pages/work-words.ts, `bodyCopy`;
 * src/lib/pages/page-words.ts), so nothing shows past its last.
 */
export function blankListPast(list: string, count: number, copy: SiteCopy): Record<string, string> {
  const head = `${list}.`;
  const out: Record<string, string> = {};
  for (const key of new Set([...Object.keys(DEFAULT_COPY), ...Object.keys(copy)])) {
    if (!key.startsWith(head)) continue;
    const n = Number(key.slice(head.length).split(".")[0]);
    if (Number.isInteger(n) && n > count) out[key] = "";
  }
  return out;
}

/** A page's reader of its slots (`slots`, one of ./surfaces.ts's lists), for a server page that draws its words itself. */
export function wordsFor(copy: SiteCopy, slots: readonly string[]): T {
  return makeT(resolveCopy(copy, slots));
}
