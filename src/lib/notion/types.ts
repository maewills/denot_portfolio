/**
 * The shapes of Notion's API that Field Notes reads, as far as it cares.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/notion/rows.ts).
 *
 * Imports nothing, so client components and tests load it as it is.
 */

/** The parts of a Notion rich-text run the site reads. */
export type RichRun = {
  type?: string;
  plain_text?: string;
  href?: string | null;
  annotations?: Partial<Annotations>;
  text?: { content?: string; link?: { url?: string } | null };
  mention?: Record<string, unknown> & { type?: string };
  equation?: { expression?: string };
};

export type Annotations = {
  bold: boolean;
  italic: boolean;
  strikethrough: boolean;
  underline: boolean;
  code: boolean;
  color: string;
};

export type FileValue = {
  name?: string;
  type?: string;
  file?: { url?: string; expiry_time?: string };
  external?: { url?: string };
  file_upload?: { id?: string };
};

export type Property = {
  type?: string;
  title?: RichRun[];
  rich_text?: RichRun[];
  checkbox?: boolean;
  select?: { name?: string; color?: string } | null;
  multi_select?: { name?: string; color?: string }[];
  status?: { name?: string; color?: string } | null;
  date?: { start?: string; end?: string | null; time_zone?: string | null } | null;
  number?: number | null;
  url?: string | null;
  files?: FileValue[];
};

export type IconValue =
  | { type: "emoji"; emoji?: string }
  | { type: "external"; external?: { url?: string } }
  | { type: "file"; file?: { url?: string } }
  | { type: "custom_emoji"; custom_emoji?: { url?: string; name?: string } }
  | { type: "icon"; icon?: { name?: string; color?: string } }
  | { type?: string };

/** A page from a data-source query, as far as the site cares. */
export type NotionRow = {
  /** Always there: rows without one are dropped where they are read (everyRow). */
  id: string;
  object?: string;
  url?: string;
  created_time?: string;
  last_edited_time?: string;
  in_trash?: boolean;
  archived?: boolean;
  icon?: IconValue | null;
  cover?: { type?: string; external?: { url?: string }; file?: { url?: string } } | null;
  properties?: Record<string, Property | undefined>;
};

/** One page of a query's answer. */
export type RowsPage = { results: unknown[]; has_more: boolean; next_cursor: string | null };

/** Notion's colours for a select option or a run of text. */
export const NOTION_COLORS = ["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"] as const;
export type NotionColor = (typeof NOTION_COLORS)[number];

/** A tag-like value: a select option, with Notion's colour for it. */
export type Tag = { name: string; color: NotionColor };

/**
 * Where a picture or a file lives in Notion, without its address: Notion's
 * own file addresses expire after an hour, so the site never prints one.
 * `src/lib/media/media.ts` signs one of these into a /media/ URL on this
 * site, and the media route asks Notion for a fresh address when it is fetched.
 * An outside (external) address is kept, because it does not expire; the
 * route fetches it too, so a reader's browser never contacts the host.
 */
export type MediaRef = {
  /** the page or block that holds the file */
  owner: "page" | "block";
  id: string;
  /** which of the owner's files */
  field: "cover" | "icon" | "prop" | "block";
  prop?: string;
  index?: number;
  /** the owner's last edit: a new upload changes it, and with it the URL */
  v: string;
  /** for an external file, its address */
  external?: string;
  name?: string;
};

/** Notion's icon colours, as its API names them; gray when none is set. */
export const NOTION_ICON_COLORS = ["gray", "lightgray", "brown", "yellow", "orange", "green", "blue", "purple", "pink", "red"] as const;
export type NotionIconColor = (typeof NOTION_ICON_COLORS)[number];

/**
 * A page's or a callout's icon: an emoji, or a picture fetched through
 * /media/ (an upload, an outside picture, or one of Notion's own icons as
 * Notion draws it).
 */
export type Icon = { type: "emoji"; emoji: string } | { type: "image"; media: MediaRef };
