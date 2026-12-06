/**
 * Reading a Notion row's properties into plain values.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/notion/rows.ts):
 * the helpers only, without the many-kinds-in-one-database reader.
 *
 * Nothing here talks to Notion or to Next, so tests load it as it is.
 */
import {
  NOTION_COLORS,
  NOTION_ICON_COLORS,
  type Icon,
  type IconValue,
  type MediaRef,
  type NotionColor,
  type NotionIconColor,
  type NotionRow,
  type Property,
  type RichRun,
  type RowsPage,
  type Tag,
} from "./types";

// ---------------------------------------------------------------- text

/** The runs as plain text. */
export function plainText(runs: RichRun[] | undefined): string {
  return (runs ?? []).map((run) => run.plain_text ?? "").join("");
}

/** Text cut to `max` characters at a word, with an ellipsis. */
export function cutAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.\u2013\u2014-]+$/, "")}…`;
}

// ---------------------------------------------------------------- properties

/** A row's property by its name. */
export function rowProperty(row: NotionRow, name: string): Property | undefined {
  return row.properties?.[name];
}
const prop = rowProperty;

/** A row's title, whatever the title property happens to be called. */
export function rowTitle(row: NotionRow): string {
  const title = Object.values(row.properties ?? {}).find((p) => p?.type === "title");
  return plainText(title?.title).trim();
}

/** A rich-text property as plain words. */
export const textOf = (row: NotionRow, name: string): string => plainText(prop(row, name)?.rich_text).trim();

/** A URL property's address, trimmed ("" when empty). */
export const urlOf = (row: NotionRow, name: string): string => (prop(row, name)?.url ?? "").trim();

/** One of Notion's colours for an option, rather than any other word. */
const isNotionColor = (raw: string | undefined): raw is NotionColor => NOTION_COLORS.includes(raw as NotionColor);
const color = (raw: string | undefined): NotionColor => (isNotionColor(raw) ? raw : "default");

export function selectOf(row: NotionRow, name: string): Tag | undefined {
  const p = prop(row, name);
  const value = p?.select ?? p?.status;
  const optionName = value?.name?.trim();
  return optionName ? { name: optionName, color: color(value?.color) } : undefined;
}

export function multiSelectOf(row: NotionRow, name: string): Tag[] {
  return (prop(row, name)?.multi_select ?? [])
    .filter((o) => o.name?.trim())
    .map((o) => ({ name: (o.name as string).trim(), color: color(o.color) }));
}

export const checkboxOf = (row: NotionRow, name: string): boolean => prop(row, name)?.checkbox === true;

export function numberOf(row: NotionRow, name: string): number | undefined {
  const n = prop(row, name)?.number;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

/**
 * A date property's start as the site keeps it: a date alone stays a date,
 * and a time is one exact moment, with its offset. Notion writes a time
 * picked in its date picker with the offset of the zone picked there; one
 * given with a named zone and no offset (`time_zone`) takes that zone's
 * offset at that moment, summer time and all, so "16:00, Europe/London" is
 * 16:00 in London. A time with neither is UTC. The date part is left as
 * written, so the day printed is the day in Notion.
 */
export function dateOf(row: NotionRow, name: string): string | undefined {
  const date = prop(row, name)?.date;
  return date?.start ? zonedTime(date.start, date.time_zone) : undefined;
}

/** A Notion date's start, with the offset its zone keeps at that time when
 *  it has a time and no offset of its own (see dateOf). */
export function zonedTime(start: string, zone?: string | null): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(start) || /(?:Z|[+-]\d{2}:\d{2})$/i.test(start)) return start;
  return start + (zone ? offsetIn(zone, start) : "Z");
}

/** The UTC offset ("+01:00") a named zone keeps at a wall-clock time, or "Z"
 *  for a zone nobody knows. The zone's offset is read where that wall time
 *  falls, then read again there, so a change of clocks between the two is
 *  caught. */
export function offsetIn(zone: string, wall: string): string {
  const m = wall.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return "Z";
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "Z";
  }
  // how far the zone's clock runs ahead of UTC at a moment
  const ahead = (t: number) => {
    const part = Object.fromEntries(format.formatToParts(new Date(t)).map((p) => [p.type, Number(p.value)]));
    return Date.UTC(part.year, part.month - 1, part.day, part.hour % 24, part.minute, part.second) - t;
  };
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
  const minutes = Math.round(ahead(asUtc - ahead(asUtc)) / 60000);
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

/**
 * A file's version, for its address on this site (src/lib/media/media.ts),
 * which browsers and the CDN keep for a year: it changes when the file does,
 * and only then. Notion's address for a file it hosts keeps its path (the
 * workspace, the file's own id, its name) and changes only its signature,
 * hourly; an outside file's address is the file. So the version is a hash of
 * the host and the path, and the row's or block's last edit only where there
 * is no address to read. An edit to a note's words then leaves its pictures'
 * addresses, and every cache of them, as they were.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/notion/rows.ts).
 */
export function fileVersion(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  let where: string;
  try {
    const parsed = new URL(url);
    where = `${parsed.host}${parsed.pathname}`;
  } catch {
    return fallback;
  }
  // FNV-1a from two starting points: 64 bits, as 16 hex characters
  let a = 0x811c9dc5;
  let b = 0x050c5d1f;
  for (let i = 0; i < where.length; i++) {
    const c = where.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x01000193) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}

/** A version made from a file's address (fileVersion), as opposed to the last
 *  edit that stands in where there was none to read. */
export const FILE_VERSION = /^[0-9a-f]{16}$/;

/** The address of the file an icon shows, where Notion gives one. */
export function iconFileUrl(icon: IconValue | null | undefined): string | undefined {
  if (!icon) return undefined;
  if (icon.type === "file" && "file" in icon) return icon.file?.url;
  if (icon.type === "custom_emoji" && "custom_emoji" in icon) return icon.custom_emoji?.url;
  if (icon.type === "external" && "external" in icon) return icon.external?.url;
  return undefined;
}

/** A files property's files as media references, in order. */
export function filesOf(row: NotionRow, name: string): MediaRef[] {
  const files = prop(row, name)?.files ?? [];
  return files.flatMap((f, index) => {
    const external = f.type === "external" ? f.external?.url?.trim() : undefined;
    if (f.type === "external" && !external) return [];
    return [
      {
        owner: "page" as const,
        id: row.id,
        field: "prop" as const,
        prop: name,
        index,
        v: fileVersion(external ?? f.file?.url, row.last_edited_time ?? ""),
        ...(external ? { external } : {}),
        ...(f.name ? { name: f.name } : {}),
      },
    ];
  });
}

/** The page's own Notion cover, the one Notion draws above its title. */
export function pageCoverOf(row: NotionRow): MediaRef | undefined {
  const cover = row.cover;
  if (!cover) return undefined;
  if (cover.type === "external") {
    const url = cover.external?.url?.trim();
    return url ? { owner: "page", id: row.id, field: "cover", v: fileVersion(url, row.last_edited_time ?? ""), external: url } : undefined;
  }
  if (cover.type === "file") return { owner: "page", id: row.id, field: "cover", v: fileVersion(cover.file?.url, row.last_edited_time ?? "") };
  return undefined;
}

/** Notion's own icon, as Notion's site draws it. */
export function notionIconUrl(name: string, color: NotionIconColor): string {
  return `https://www.notion.so/icons/${encodeURIComponent(name)}_${color}.svg`;
}

/** A colour Notion gives an icon, or gray for anything else. */
export function notionIconColor(value: unknown): NotionIconColor {
  return (NOTION_ICON_COLORS as readonly string[]).includes(value as string) ? (value as NotionIconColor) : "gray";
}

/**
 * An icon as Notion's API gives it (a page's, or a callout's), as plain data.
 * `ref` names where its picture is fetched from, given the address of one
 * hosted elsewhere.
 */
export function iconFrom(icon: IconValue | null | undefined, ref: (external?: string) => MediaRef): Icon | undefined {
  if (!icon) return undefined;
  if (icon.type === "emoji" && "emoji" in icon && icon.emoji) return { type: "emoji", emoji: icon.emoji };
  if (icon.type === "external" && "external" in icon) {
    const url = icon.external?.url?.trim();
    return url ? { type: "image", media: ref(url) } : undefined;
  }
  if (icon.type === "icon" && "icon" in icon && icon.icon?.name) {
    return { type: "image", media: ref(notionIconUrl(icon.icon.name, notionIconColor(icon.icon.color))) };
  }
  // a Notion upload or a workspace's custom emoji: both are files Notion
  // hosts, fetched fresh by the media route
  if (icon.type === "file" || icon.type === "custom_emoji") return { type: "image", media: ref() };
  return undefined;
}

/** A page's icon. */
export function pageIconOf(row: NotionRow): Icon | undefined {
  return iconFrom(row.icon, (external) => ({
    owner: "page",
    id: row.id,
    field: "icon",
    v: fileVersion(external ?? iconFileUrl(row.icon), row.last_edited_time ?? ""),
    ...(external ? { external } : {}),
  }));
}

// ---------------------------------------------------------------- slugs

/** Lowercase ASCII words joined by hyphens: "Hello, World!" → "hello-world". */
export function slugify(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A slug for words with no Latin letter in them ("ニュース"), which `slugify`
 * leaves empty: the letters and digits of any script, joined by hyphens.
 */
export function wordSlug(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** A note's address from its Slug, or from its title when Slug is empty.
 *  Slashes join as hyphens, so "CI/CD basics" is "ci-cd-basics". */
export function noteSlug(slug: string, title: string): string {
  const source = slug.trim() || title;
  return source
    .split("/")
    .map((part) => slugify(part) || wordSlug(part))
    .filter(Boolean)
    .join("-");
}

// ---------------------------------------------------------------- queries

/** A page row: what a query's results hold besides data sources (which a
 *  search can return), and with the id every row is known by. This is the
 *  one door rows come in by, so a row's id is never checked again past it. */
export const isPageRow = (result: unknown): result is NotionRow => {
  if (typeof result !== "object" || result === null || (result as { object?: unknown }).object === "data_source") return false;
  const id = (result as { id?: unknown }).id;
  return typeof id === "string" && id !== "";
};

/** Every row a query's pages hold, a hundred to a request: `body` gives the
 *  query for each page's cursor. Pages are asked for one after another, never
 *  in parallel: Notion allows about three requests a second per integration. */
export async function everyRow<B>(query: (body: B) => Promise<RowsPage>, body: (cursor?: string) => B): Promise<NotionRow[]> {
  const rows: NotionRow[] = [];
  let cursor: string | undefined;
  do {
    const page = await query(body(cursor));
    rows.push(...page.results.filter(isPageRow));
    cursor = page.has_more && page.next_cursor ? page.next_cursor : undefined;
  } while (cursor);
  return rows;
}
