/**
 * A sample note holding every block and text style Field Notes can draw, for
 * looking at the design in one place (/field-notes/style-sample). It is not a
 * row in Notion: the blocks below are written in Notion's own shape and go
 * through the same tree-builder and renderer as a real note, so what the page
 * shows is exactly what a note would.
 *
 * The page is kept out of the index, the tag pages, the feed, the sitemap and
 * search engines. Its pictures and files are the site's own public files.
 */
import { fetchBlockTree, type ReadBlock } from "@/lib/notion/blocks";
import { undashedId } from "@/lib/notion/config";
import type { Paginated } from "@/lib/notion/types";
import { SITE_URL } from "@/lib/site-url";

type Run = Record<string, unknown>;
type Style = { bold?: boolean; italic?: boolean; code?: boolean; strikethrough?: boolean; underline?: boolean; color?: string; link?: string };
type Spec = { type: string; payload?: Record<string, unknown>; children?: Spec[] };

const t = (content: string, style: Style = {}): Run => ({
  type: "text",
  text: { content, link: style.link ? { url: style.link } : null },
  annotations: {
    bold: Boolean(style.bold),
    italic: Boolean(style.italic),
    strikethrough: Boolean(style.strikethrough),
    underline: Boolean(style.underline),
    code: Boolean(style.code),
    color: style.color ?? "default",
  },
  plain_text: content,
  href: style.link ?? null,
});

const equationRun = (expression: string): Run => ({
  type: "equation",
  equation: { expression },
  annotations: { bold: false, italic: false, strikethrough: false, underline: false, code: false, color: "default" },
  plain_text: expression,
  href: null,
});

const b = (type: string, payload: Record<string, unknown> = {}, children?: Spec[]): Spec => ({ type, payload, children });
const p = (...runs: Run[]) => b("paragraph", { rich_text: runs, color: "default" });
const h = (level: 1 | 2 | 3 | 4, text: string) => b(`heading_${level}`, { rich_text: [t(text)], color: "default", is_toggleable: false });
const li = (text: string, children?: Spec[]) => b("bulleted_list_item", { rich_text: [t(text)], color: "default" }, children);
const ni = (text: string, children?: Spec[]) => b("numbered_list_item", { rich_text: [t(text)], color: "default" }, children);
const external = (path: string) => ({ type: "external", external: { url: `${SITE_URL}${path}` } });

const COLORS = ["gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"] as const;

/** The note's own facts, as the page's header draws them. */
export const SAMPLE = {
  title: "Every style, on one page",
  description: "A sample note that uses each block and each kind of text Field Notes can draw, so the whole design can be checked at once.",
  category: "Style sample",
  date: "2026-11-30",
  tags: [
    { name: "Design", color: "purple" },
    { name: "Process", color: "orange" },
    { name: "Code", color: "blue" },
  ],
} as const;

const BODY: Spec[] = [
  p(
    t("This first paragraph opens with a drop cap. It carries "),
    t("bold", { bold: true }),
    t(", "),
    t("italic", { italic: true }),
    t(", "),
    t("underline", { underline: true }),
    t(", "),
    t("strikethrough", { strikethrough: true }),
    t(", "),
    t("inline code", { code: true }),
    t(", "),
    t("a link to the home page", { link: "https://denot.app/" }),
    t(", "),
    t("a link elsewhere", { link: "https://www.notion.com/" }),
    t(" and an equation in the line, "),
    equationRun("e^{i\\pi} + 1 = 0"),
    t("."),
  ),
  b("table_of_contents", { color: "default" }),

  h(1, "Headings"),
  p(t("Four levels of heading. The largest carries a small leaf block above it.")),
  h(2, "A second-level heading"),
  p(t("Body copy under a second-level heading, long enough to wrap onto a second line so the leading and the measure can be judged properly.")),
  h(3, "A third-level heading"),
  p(t("Body copy under a third-level heading.")),
  h(4, "A fourth-level heading"),
  p(t("Body copy under the smallest heading, which is set as a small label.")),

  h(1, "Colour"),
  p(...COLORS.flatMap((color) => [t(color, { color }), t("  ")])),
  p(...COLORS.flatMap((color) => [t(color, { color: `${color}_background` }), t("  ")])),
  b("paragraph", { rich_text: [t("A whole paragraph can be coloured too, as this one is.")], color: "blue" }),
  b("paragraph", { rich_text: [t("Or given a background, as this one is.")], color: "yellow_background" }),

  h(1, "Lists"),
  li("A bulleted item, marked with four petals", [li("A nested item, with a paler mark", [li("And one nested again")])]),
  li("A second bulleted item"),
  li("A third, long enough to wrap onto a second line so the hanging indent under the mark can be checked"),
  ni("A numbered item", [ni("A nested numbered item"), ni("And another")]),
  ni("A second numbered item"),
  ni("A third numbered item"),
  b("to_do", { rich_text: [t("A task that is done")], checked: true, color: "default" }),
  b("to_do", { rich_text: [t("A task still to do")], checked: false, color: "default" }),

  h(1, "Quotes, callouts and toggles"),
  b("quote", { rich_text: [t("A quotation, set in italic beside a sprig. Make the mark, then make it mean something.")], color: "default" }),
  b("callout", { rich_text: [t("A callout with an icon of its own and a yellow background.")], icon: { type: "emoji", emoji: "🕯️" }, color: "yellow_background" }),
  b("callout", { rich_text: [t("A callout with no icon, which takes the site's star.")], icon: null, color: "default" }),
  b("callout", { rich_text: [t("A callout on a blue background.")], icon: { type: "emoji", emoji: "📎" }, color: "blue_background" }),
  b("toggle", { rich_text: [t("A toggle: open it to read what is inside")], color: "default" }, [
    p(t("The words inside a toggle, with "), t("formatting", { bold: true }), t(" of their own.")),
    li("And a list item inside it"),
  ]),

  h(1, "Dividers"),
  p(t("A divider follows this line.")),
  b("divider"),
  p(t("And the text carries on after it.")),

  h(1, "Code and maths"),
  b("code", {
    rich_text: [t('export function spell(name: string): string {\n  // a comment, quietly\n  return `* ${name} *`;\n}\n\nconsole.log(spell("moon"), 42);')],
    language: "typescript",
    caption: [t("spell.ts")],
  }),
  b("code", { rich_text: [t(".grid {\n  display: grid;\n  grid-template-columns: repeat(12, 1fr); /* twelve */\n}")], language: "css", caption: [] }),
  b("equation", { expression: "c = \\frac{w - g(n-1)}{n}" }),

  h(1, "Pictures and media"),
  b("image", { ...external("/work/starboard-desktop.jpg"), caption: [t("Alt: The Starboard Manifest site on a desktop screen\nA picture with a caption beneath it.")] }),
  b("video", { type: "external", external: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }, caption: [t("A video, which loads nothing until play is pressed")] }),
  b("file", { ...external("/work/starboard-phone.jpg"), caption: [], name: "a-file-to-download.jpg" }),

  h(1, "Tables and columns"),
  b("table", { table_width: 3, has_column_header: true, has_row_header: true }, [
    b("table_row", { cells: [[t("Part")], [t("Width")], [t("Note")]] }),
    b("table_row", { cells: [[t("Column")], [t("72px")], [t("Twelve of them")]] }),
    b("table_row", { cells: [[t("Gutter")], [t("24px")], [t("Wider than you think")]] }),
    b("table_row", { cells: [[t("Margin")], [t("48px")], [t("Room for a pencil")]] }),
  ]),
  b("column_list", {}, [
    b("column", { width_ratio: 0.5 }, [p(t("The left column of two: the plan."))]),
    b("column", { width_ratio: 0.5 }, [p(t("The right column of two: what actually happened."))]),
  ]),
  b("column_list", {}, [
    b("column", { width_ratio: 0.33 }, [p(t("One of three."))]),
    b("column", { width_ratio: 0.33 }, [p(t("Two of three."))]),
    b("column", { width_ratio: 0.34 }, [p(t("Three of three."))]),
  ]),

  h(1, "Links to other places"),
  b("bookmark", { url: "https://www.notion.com/", caption: [t("A bookmark, with a caption: where these notes are written.")] }),
  b("embed", { url: "https://www.figma.com/", caption: [t("An embed, shown as a link out")] }),
  b("link_preview", { url: "https://github.com/maewills" }),
  b("child_page", { title: "A page inside this note" }),
  b("synced_block", { synced_from: null }, [p(t("Words from a synced block, kept in step across notes."))]),
];

const ROOT = "5a3f1e00-0000-4000-8000-000000000000";
const EDITED = "2026-11-30T00:00:00.000Z";
const bare = undashedId;

/** The blocks as Notion would list them: each parent's children, in order. */
function listing(): Record<string, unknown[]> {
  const children: Record<string, unknown[]> = {};
  let n = 0;
  const place = (parent: string, specs: Spec[]) => {
    children[bare(parent)] = specs.map((spec) => {
      n += 1;
      const id = `5a3f1e00-0000-4000-8000-${String(n).padStart(12, "0")}`;
      if (spec.children?.length) place(id, spec.children);
      return {
        object: "block",
        id,
        type: spec.type,
        created_time: EDITED,
        last_edited_time: EDITED,
        has_children: Boolean(spec.children?.length),
        archived: false,
        in_trash: false,
        [spec.type]: spec.payload ?? {},
      };
    });
  };
  place(ROOT, BODY);
  return children;
}

/** The sample's body, as the same block tree a real note is drawn from: read
 *  by the same reader, from a listing held here rather than asked of Notion. */
export function sampleBlocks(): Promise<ReadBlock[]> {
  const children = listing();
  const list = (id: string): Promise<Paginated> => Promise.resolve({ results: children[bare(id)] ?? [], has_more: false, next_cursor: null });
  return fetchBlockTree(ROOT, list);
}
