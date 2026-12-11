/**
 * A note's body, drawn the way Notion draws it, in the site's own paper and
 * inks: every block type the API returns, with the colours, toggles,
 * callouts and lists an editor uses. Pictures and files come from the site's
 * /media/ route; videos load only when asked; anything that would open a
 * private part of Notion is left out.
 *
 * The styles are globals.css's Field Notes section (`.fn-prose .n-*`).
 */
import { createElement } from "react";
import type React from "react";

import { videoFor, type Video } from "@/lib/media/embeds";
import { fillIn } from "@/lib/copy/reader";
import { hostOf } from "@/lib/site/web-address";
import { decodedOrRaw } from "@/lib/site-url";
import { captionLanguage, isCaptionFile, languageName } from "@/lib/media/captions";
import { mediaUrl } from "@/lib/media/media";
import { pictureProps } from "@/lib/media/display-widths";
import { splitCaption } from "@/lib/notion/alt-text";
import type { ReadBlock } from "@/lib/notion/blocks";
import { undashedId } from "@/lib/notion/config";
import { outsideLink } from "@/lib/notion/href";
import { fileVersion, iconFileUrl, iconFrom, plainText } from "@/lib/notion/properties";
import { payloadOf } from "@/lib/notion/payloads";
import type { RichRun } from "@/lib/notion/types";
import { colorClass } from "@/lib/field-notes/notion-colors";
import { CodeBlock } from "./CodeBlock";
import type { RenderContext } from "./context";
import { BlockEquation } from "./Equation";
import { NotionIcon } from "./NotionIcon";
import { Anchor, resolveHref, RichText } from "./RichText";
import { VideoEmbed } from "./VideoEmbed";
import { logFor } from "@/lib/log/log";


const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

/** Children of a block, indented as Notion indents them. */
function Children({ blocks, ctx }: { blocks?: ReadBlock[]; ctx: RenderContext }) {
  if (!blocks?.length) return null;
  return (
    <div className="n-children">
      <Blocks blocks={blocks} ctx={ctx} />
    </div>
  );
}

const LIST_TYPES = ["bulleted_list_item", "numbered_list_item"] as const;
type ListKind = (typeof LIST_TYPES)[number];
const isListKind = (type: string): type is ListKind => (LIST_TYPES as readonly string[]).includes(type);

/** Consecutive list items of one kind, as one list; a film uploaded to the
 *  page, with the caption files straight after it as its `tracks`. */
type Group = { list: ListKind; items: ReadBlock[] } | { block: ReadBlock; tracks?: ReadBlock[] };

/** A film the browser's own player plays: uploaded, or an address of a file,
 *  not YouTube's or Vimeo's (whose players have captions of their own). */
const playsHere = (block: ReadBlock) => {
  if (block.type !== "video") return false;
  const p = payloadOf(block);
  return Boolean(p.media) && !(p.source === "external" && videoFor(p.external ?? undefined));
};

/** A file's own name: as uploaded, or the end of its address. */
const fileName = (block: ReadBlock) => {
  const p = payloadOf(block);
  return p.name || decodedOrRaw(p.external?.split(/[?#]/)[0].split("/").pop() ?? "");
};

/** A WebVTT file (src/lib/media/captions.ts). */
const isCaptions = (block: ReadBlock) => block.type === "file" && Boolean(payloadOf(block).media) && isCaptionFile(fileName(block));

function group(blocks: ReadBlock[]): Group[] {
  const out: Group[] = [];
  for (const block of blocks) {
    const last = out[out.length - 1];
    const type = block.type;
    if (isListKind(type)) {
      if (last && "list" in last && last.list === type) last.items.push(block);
      else out.push({ list: type, items: [block] });
    } else if (last && "block" in last && playsHere(last.block) && isCaptions(block)) (last.tracks ??= []).push(block);
    else out.push({ block });
  }
  return out;
}

/** Every block in order, list items gathered into their lists and a film's
 *  caption files into the film. */
export function Blocks({ blocks, ctx }: { blocks: ReadBlock[]; ctx: RenderContext }) {
  return (
    <>
      {group(blocks).map((g) =>
        "list" in g ? (
          <List key={g.items[0].id} kind={g.list} items={g.items} ctx={ctx} />
        ) : (
          <Block key={g.block.id} block={g.block} tracks={g.tracks} ctx={ctx} />
        ),
      )}
    </>
  );
}

/**
 * A film's captions, one `<track>` per caption file, in the language its name
 * ends with; the first on unless the visitor turns it off. The file's caption
 * in Notion, if it has one, names it in the player's menu ("English, with
 * sounds"); otherwise the language does.
 */
function Tracks({ tracks }: { tracks?: ReadBlock[] }) {
  return tracks?.map((track, i) => {
    const p = payloadOf(track);
    const name = fileName(track);
    const lang = captionLanguage(name);
    return (
      <track
        key={track.id}
        kind="captions"
        src={mediaUrl(p.media!, "captions.vtt")}
        srcLang={lang}
        label={plainText(p.caption).trim() || languageName(lang)}
        default={i === 0}
      />
    );
  });
}

function List({ kind, items, ctx }: { kind: ListKind; items: ReadBlock[]; ctx: RenderContext }) {
  const Tag = kind === "numbered_list_item" ? "ol" : "ul";
  const start = kind === "numbered_list_item" ? payloadOf(items[0]).list_start_index : undefined;
  return (
    <Tag className={kind === "numbered_list_item" ? "n-ol" : "n-ul"} {...(start && start > 1 ? { start } : {})}>
      {items.map((item) => {
        const p = payloadOf(item);
        return (
          <li key={item.id} className={colorClass(p.color) || undefined}>
            <RichText runs={p.rich_text} ctx={ctx} />
            {item.children?.length ? <Blocks blocks={item.children} ctx={ctx} /> : null}
          </li>
        );
      })}
    </Tag>
  );
}

/** A callout's icon as Notion gives it; the site's star when it has none. */
function CalloutIcon({ block }: { block: ReadBlock }) {
  const raw = payloadOf(block).icon;
  const icon = iconFrom(raw, (external) => ({
    owner: "block",
    id: block.id,
    field: "icon",
    v: fileVersion(external ?? iconFileUrl(raw), block.edited ?? ""),
    ...(external ? { external } : {}),
  }));
  return icon ? <NotionIcon icon={icon} /> : <span className="n-callout-star">✦</span>;
}

const HEADING_TAG = { heading_1: "h2", heading_2: "h3", heading_3: "h4", heading_4: "h5" } as const;
const HEADING_CLASS = { heading_1: "n-h1", heading_2: "n-h2", heading_3: "n-h3", heading_4: "n-h4" } as const;

/** A block with its caption under it: the block's own, or the one given
 *  (a picture's, without its alt line). */
function Figure({
  block,
  ctx,
  caption,
  className,
  children,
}: {
  block: ReadBlock;
  ctx: RenderContext;
  caption?: RichRun[];
  className?: string;
  children: React.ReactNode;
}) {
  const runs = caption ?? payloadOf(block).caption;
  return (
    <figure className={cx("n-figure", className)}>
      {children}
      {runs?.length ? (
        <figcaption className="n-caption">
          <RichText runs={runs} ctx={ctx} />
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A link drawn as a bookmark card. */
function LinkCard({ href, title, caption }: { href: string; title?: string; caption?: string }) {
  return (
    <a href={href} {...outsideLink(href)} className="n-bookmark">
      <span className="n-bookmark-title">{title || hostOf(href)}</span>
      {caption ? <span className="n-bookmark-caption">{caption}</span> : null}
      <span className="n-bookmark-url">{href}</span>
    </a>
  );
}

/** A video's words, with its provider filled in. */
function videoLabels(labels: RenderContext["labels"], provider: string) {
  const fill = (text: string) => fillIn(text, { provider });
  return { title: fill(labels.video), play: fill(labels.play), note: fill(labels.playNote), watch: fill(labels.watchOn) };
}

/** A YouTube or Vimeo film in its figure, titled by the block's caption. */
function VideoFigure({ block, ctx, video }: { block: ReadBlock; ctx: RenderContext; video: Video }) {
  const words = videoLabels(ctx.labels, video.provider);
  return (
    <Figure block={block} ctx={ctx}>
      <VideoEmbed embedUrl={video.embedUrl} watchUrl={video.watchUrl} title={plainText(payloadOf(block).caption) || words.title} labels={words} />
    </Figure>
  );
}

/** A file to open or download, served from this site. */
function FileCard({ block, verb, ctx }: { block: ReadBlock; verb: string; ctx: RenderContext }) {
  const p = payloadOf(block);
  if (!p.media) return null;
  const href = mediaUrl(p.media, block.type === "pdf" ? "document.pdf" : "file");
  const name = p.name || plainText(p.caption) || (block.type === "pdf" ? ctx.labels.pdf : ctx.labels.file);
  return (
    <a href={href} className="n-file">
      <span aria-hidden="true" className="n-file-mark">
        ◆
      </span>
      <span className="n-file-name">{name}</span>
      <span className="n-file-verb">{verb}</span>
    </a>
  );
}

function Block({ block, tracks, ctx }: { block: ReadBlock; tracks?: ReadBlock[]; ctx: RenderContext }): React.ReactNode {
  const p = payloadOf(block);
  const color = colorClass(p.color);
  switch (block.type) {
    case "paragraph":
      return (
        <>
          <p className={cx("n-block", color)}>
            <RichText runs={p.rich_text} ctx={ctx} />
          </p>
          <Children blocks={block.children} ctx={ctx} />
        </>
      );

    case "heading_1":
    case "heading_2":
    case "heading_3":
    case "heading_4": {
      // the element is chosen by the outline (collectHeadings), so the tag is a string
      const heading = createElement(
        ctx.tags.get(block.id) ?? HEADING_TAG[block.type],
        { id: ctx.anchors.get(block.id), className: cx(HEADING_CLASS[block.type], color) },
        <RichText runs={p.rich_text} ctx={ctx} />,
      );
      if (!p.is_toggleable) return heading;
      return (
        <details className="n-toggle n-toggle-heading">
          <summary>
            <span aria-hidden="true" className="n-toggle-mark">
              ▶
            </span>
            <span className="n-toggle-label">{heading}</span>
          </summary>
          <Children blocks={block.children} ctx={ctx} />
        </details>
      );
    }

    case "to_do":
      return (
        <div className={cx("n-todo", color)}>
          <span className="n-check" data-checked={p.checked ? "true" : "false"} role="img" aria-label={p.checked ? ctx.labels.done : ctx.labels.notDone}>
            {p.checked ? "✓" : ""}
          </span>
          <div className={p.checked ? "n-todo-text n-todo-done" : "n-todo-text"}>
            <RichText runs={p.rich_text} ctx={ctx} />
            <Children blocks={block.children} ctx={ctx} />
          </div>
        </div>
      );

    case "toggle":
      return (
        <details className={cx("n-toggle", color)}>
          <summary>
            <span aria-hidden="true" className="n-toggle-mark">
              ▶
            </span>
            <span className="n-toggle-label">
              <RichText runs={p.rich_text} ctx={ctx} />
            </span>
          </summary>
          <Children blocks={block.children} ctx={ctx} />
        </details>
      );

    case "quote":
      return (
        <blockquote className={cx("n-quote", "sprig-quote", color)}>
          <RichText runs={p.rich_text} ctx={ctx} />
          {block.children?.length ? <Blocks blocks={block.children} ctx={ctx} /> : null}
        </blockquote>
      );

    case "callout": {
      const tint = p.color && p.color.endsWith("_background") ? color : "";
      return (
        <aside className={cx("n-callout", tint, !tint && color)}>
          <span aria-hidden="true" className="n-callout-icon">
            <CalloutIcon block={block} />
          </span>
          <div className="n-callout-body">
            <div>
              <RichText runs={p.rich_text} ctx={ctx} />
            </div>
            {block.children?.length ? <Blocks blocks={block.children} ctx={ctx} /> : null}
          </div>
        </aside>
      );
    }

    case "divider":
      return (
        <div className="n-divider divider-tarot" role="separator">
          <span aria-hidden="true">✦</span>
        </div>
      );

    case "code":
      return (
        <CodeBlock
          code={plainText(p.rich_text)}
          language={p.language ?? "plain text"}
          caption={p.caption?.length ? plainText(p.caption) : undefined}
          labels={{ copy: ctx.labels.copy, copied: ctx.labels.copied, failed: ctx.labels.copyFailed }}
        />
      );

    case "equation":
      return <BlockEquation expression={p.expression ?? ""} />;

    case "image": {
      if (!p.media) return null;
      // the caption's "Alt:" line is read, not shown (src/lib/notion/alt-text.ts);
      // without one, the caption under the picture is its description, read
      // once, so the picture itself is not announced a second time
      const { caption, alt } = splitCaption(p.caption);
      // its file's size, where read (src/lib/content/note-pictures.ts), keeps
      // its place on the page before it arrives
      const size = p.size ? { width: p.size.width, height: p.size.height } : {};
      return (
        <Figure block={block} ctx={ctx} caption={caption} className="n-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...pictureProps(mediaUrl(p.media, "image"), "(min-width: 760px) 680px, 100vw")} {...size} alt={alt ?? ""} />
        </Figure>
      );
    }

    case "video": {
      const video = p.source === "external" ? videoFor(p.external ?? undefined) : undefined;
      if (video) return <VideoFigure block={block} ctx={ctx} video={video} />;
      if (!p.media) return null;
      const src = mediaUrl(p.media, "video");
      return (
        <Figure block={block} ctx={ctx}>
          <video controls preload="metadata" src={src} className="n-media">
            <Tracks tracks={tracks} />
            <a href={src}>{ctx.labels.downloadVideo}</a>
          </video>
        </Figure>
      );
    }

    case "audio": {
      if (!p.media) return null;
      const src = mediaUrl(p.media, "audio");
      return (
        <Figure block={block} ctx={ctx}>
          <audio controls preload="metadata" src={src} className="n-media">
            <a href={src}>{ctx.labels.downloadAudio}</a>
          </audio>
        </Figure>
      );
    }

    case "pdf":
      return <FileCard block={block} verb={ctx.labels.openPdf} ctx={ctx} />;

    case "file":
      return <FileCard block={block} verb={ctx.labels.download} ctx={ctx} />;

    case "bookmark":
    case "link_preview":
    case "embed": {
      const url = p.url;
      const video = videoFor(url);
      if (video) return <VideoFigure block={block} ctx={ctx} video={video} />;
      const href = resolveHref(url, ctx);
      if (!href) return null;
      return <LinkCard href={href} caption={plainText(p.caption)} />;
    }

    case "table": {
      const rows = (block.children ?? []).filter((r) => r.type === "table_row");
      if (!rows.length) return null;
      const [first, ...rest] = rows;
      const header = p.has_column_header;
      const rowHeader = p.has_row_header;
      const cells = (row: ReadBlock, isHead: boolean) =>
        (payloadOf(row).cells ?? []).map((cell, i) => {
          const content = <RichText runs={cell} ctx={ctx} />;
          if (isHead)
            return (
              <th key={i} scope="col">
                {content}
              </th>
            );
          if (rowHeader && i === 0)
            return (
              <th key={i} scope="row">
                {content}
              </th>
            );
          return <td key={i}>{content}</td>;
        });
      return (
        <div className="n-table-wrap" role="region" aria-label={ctx.labels.table} tabIndex={0}>
          <table className="n-table">
            {header ? (
              <thead>
                <tr>{cells(first, true)}</tr>
              </thead>
            ) : null}
            <tbody>
              {(header ? rest : rows).map((row) => (
                <tr key={row.id}>{cells(row, false)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case "column_list": {
      const columns = (block.children ?? []).filter((c) => c.type === "column");
      return (
        <div className="n-columns">
          {columns.map((column) => {
            // a number, as Notion sends it: anything else in a style is CSS of its own
            const ratio = Number(payloadOf(column).width_ratio);
            return (
              <div key={column.id} className="n-column" style={{ flex: Number.isFinite(ratio) && ratio > 0 ? `${ratio} 1 0%` : "1 1 0%" }}>
                <Blocks blocks={column.children ?? []} ctx={ctx} />
              </div>
            );
          })}
        </div>
      );
    }

    case "table_of_contents":
      if (!ctx.headings.length) return null;
      return (
        <nav aria-label={ctx.labels.contents} className={cx("n-toc", color)}>
          <p className="n-toc-title">{ctx.labels.contents}</p>
          <ul>
            {ctx.headings.map((h) => (
              <li key={h.id} style={{ paddingLeft: `${(h.level - 1) * 1.25}rem` }}>
                <a href={`#${h.anchor}`}>{h.text}</a>
              </li>
            ))}
          </ul>
        </nav>
      );

    case "synced_block":
    case "column":
      return block.children?.length ? <Blocks blocks={block.children} ctx={ctx} /> : null;

    case "link_to_page": {
      const id = p.type === "page_id" && p.page_id ? undashedId(p.page_id) : undefined;
      const href = id ? ctx.pageUrl(id) : undefined;
      if (!href) return null;
      return (
        <p className="n-block">
          <Anchor href={href}>↗ {href}</Anchor>
        </p>
      );
    }

    case "child_page":
      // a page inside a note is not a row of the database, so it has no
      // address here: its title is shown, unlinked
      return p.title ? <p className="n-block n-child-page">◆ {p.title}</p> : null;

    default:
      // child databases, breadcrumbs, templates, meeting notes, tabs and
      // anything newer than this renderer: left out rather than half-drawn
      if (process.env.NODE_ENV === "development") logFor("field-notes").warn(`not drawn: a ${block.type} block`);
      return null;
  }
}

/** A whole note body in Notion's page style. */
export function NotionBody({ blocks, ctx, font = "default" }: { blocks: ReadBlock[]; ctx: RenderContext; font?: string }) {
  return (
    <div className="fn-prose" data-font={font}>
      <Blocks blocks={blocks} ctx={ctx} />
    </div>
  );
}
