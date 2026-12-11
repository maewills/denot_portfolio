// @vitest-environment node
/**
 * A note's body drawn from the stand-in Notion's every-block note
 * (e2e/support/fake-notion-data.mts), through the same block tree the site
 * fetches, as static markup.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ unstable_cache: (fn: () => unknown) => fn, revalidateTag: () => {} }));

// React cannot render an async component to static markup: the code block is
// drawn by its synchronous half here, and highlighting is tested on its own
vi.mock("./CodeBlock", async () => {
  const actual = await vi.importActual<typeof import("./CodeBlock")>("./CodeBlock");
  return { ...actual, CodeBlock: (props: Parameters<typeof actual.CodeFigure>[0]) => actual.CodeFigure({ ...props, html: null }) };
});

import { fixture } from "../../../../e2e/support/fake-notion-data.mts";
import { fetchBlockTree, type ReadBlock } from "@/lib/notion/blocks";
import type { Paginated } from "@/lib/notion/types";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { makeT } from "@/lib/copy/words";
import { blockLabels, makeContext } from "./context";
import { withPictureSizes } from "@/lib/content/note-pictures";

const labels = blockLabels(makeT(DEFAULT_COPY));
import { NotionBody } from "./NotionBlocks";
import { CodeBlock, CodeFigure } from "./CodeBlock";

const data = fixture("http://127.0.0.1:3199");
const list = async (id: string): Promise<Paginated> => ({ results: data.children[id.replace(/-/g, "")] ?? [], has_more: false, next_cursor: null });
const page = (title: string) => data.pages.find((p) => JSON.stringify(p.properties).includes(`"plain_text":"${title}"`))!;

let html = "";

beforeAll(async () => {
  vi.stubEnv("NOTION_TOKEN", "ntn_test");
  const blocks = await fetchBlockTree(page("Haunting the grid").id, list);
  const spells = page("Small spells in CSS").id.replace(/-/g, "");
  const ctx = makeContext(blocks, (id) => (id === spells ? "/field-notes/small-spells" : undefined), labels);
  html = renderToStaticMarkup(<NotionBody blocks={blocks} ctx={ctx} font="default" />);
});

describe("NotionBody", () => {
  it("draws the words with their formatting, colours and links", () => {
    expect(html).toContain("<strong>This one started</strong>");
    expect(html).toContain('<span class="n-c-orange">pumpkin-orange</span>');
    // the site's own address becomes a path, in the same tab
    expect(html).toContain('<a href="/" class="n-link">a link home</a>');
  });

  it("outlines the headings under the note's title, with anchors, and lists them", () => {
    expect(html).toMatch(/<h2 id="why-a-grid-at-all" class="n-h1">/);
    expect(html).toMatch(/<h3 id="the-checklist" class="n-h2">/);
    expect(html).toMatch(/<h4 id="in-pictures" class="n-h3">/);
    expect(html).toContain('<nav aria-label="Contents" class="n-toc">');
    expect(html).toContain('href="#in-pictures"');
  });

  it("gathers list items into lists, nested ones inside their item", () => {
    expect(html).toMatch(/<ul class="n-ul"><li>Columns that breathe<ul class="n-ul"><li>Gutters wider than you think<\/li><\/ul><\/li>/);
    expect(html).toMatch(/<ol class="n-ol"><li>Sketch it<\/li><li>Build it<\/li><li>Break it, kindly<\/li><\/ol>/);
  });

  it("links a mention of another live note to it, and a link-to-page block too", () => {
    expect(html).toContain('<a href="/field-notes/small-spells" class="n-link">Small spells in CSS</a>');
    expect(html).toContain("↗ /field-notes/small-spells");
  });

  it("draws to-dos, toggles, quotes, callouts, dividers and maths", () => {
    expect(html).toContain('data-checked="true" role="img" aria-label="Done"');
    expect(html).toContain('aria-label="Not done"');
    expect(html).toMatch(/<details class="n-toggle"><summary>/);
    // a quote wears the site's sprig in its margin (globals.css, .sprig-quote)
    expect(html).toContain('<blockquote class="n-quote sprig-quote">Make the mark, then make it mean something.</blockquote>');
    expect(html).toContain('<aside class="n-callout n-bg-yellow">');
    expect(html).toContain('<span class="n-callout-star">✦</span>');
    expect(html).toContain('class="n-divider divider-tarot" role="separator"');
    expect(html).toContain("<math");
  });

  it("serves pictures and files from the site, with the alt text from the caption", () => {
    expect(html).not.toContain("127.0.0.1:3199/files");
    expect(html).toMatch(/<img src="\/media\/[^"]+\/image\?w=1280" srcSet="[^"]+" sizes="\(min-width: 760px\) 680px, 100vw" loading="lazy" decoding="async" alt="A pencil grid on parchment under a crescent moon"\/>/);
    expect(html).toContain('<figcaption class="n-caption">The first sketch, at midnight.</figcaption>');
    expect(html).toMatch(/<a href="\/media\/[^"]+\/grid-template\.pdf" class="n-file">/);
  });

  it("gives a picture its file's size, once read, so the text under it keeps its place", async () => {
    const blocks = await withPictureSizes(await fetchBlockTree(page("Haunting the grid").id, list), async () => ({ width: 1600, height: 1000 }));
    const sized = renderToStaticMarkup(<NotionBody blocks={blocks} ctx={makeContext(blocks, () => undefined, labels)} font="default" />);
    expect(sized).toMatch(/<img src="\/media\/[^"]+\/image\?w=1280" srcSet="[^"]+" sizes="[^"]+" loading="lazy" decoding="async" width="1600" height="1000" alt="A pencil grid on parchment under a crescent moon"\/>/);
  });

  it("loads nothing from YouTube until the reader presses play", () => {
    expect(html).not.toContain("<iframe");
    expect(html).toContain("Plays from YouTube. Nothing loads from YouTube until you press play.");
    expect(html).toContain('href="https://www.youtube.com/watch?v=dQw4w9WgXcQ" target="_blank" rel="noopener noreferrer"');
  });

  it("draws a film the same card whether it came as a video or as an embedded link", () => {
    const url = "https://vimeo.com/76979871";
    // blocks as the site keeps them (src/lib/notion/blocks.ts): a video's address is its `external`
    const block = (type: string, payload: object) => ({ id: type, type, [type]: { caption: [], ...payload } }) as unknown as ReadBlock;
    const draw = (b: ReadBlock) => renderToStaticMarkup(<NotionBody blocks={[b]} ctx={makeContext([b], () => undefined, labels)} />);
    const video = draw(block("video", { source: "external", external: url }));
    expect(video).toContain('<div class="n-video">');
    expect(video).toContain("Plays from Vimeo. Nothing loads from Vimeo until you press play.");
    for (const type of ["embed", "bookmark", "link_preview"]) expect(draw(block(type, { url })), type).toBe(video);
    // a link that is no film stays a card to follow
    expect(draw(block("bookmark", { url: "https://www.notion.com/" }))).not.toContain("n-video");
  });

  it("plays a film uploaded to the note in the browser's own player, with the caption files after it as its captions", () => {
    const film = html.match(/<video [^>]*>.*?<\/video>/)?.[0] ?? "";
    expect(film).toMatch(/^<video controls="" preload="metadata" src="\/media\/[^"]+\/grid-film\.webm" class="n-media">/);
    const tracks = [...film.matchAll(/<track [^>]*\/>/g)].map(([tag]) => tag);
    expect(tracks).toHaveLength(2);
    // a name with no language is English, the site's own, and the first is on
    expect(tracks[0]).toMatch(/^<track kind="captions" src="\/media\/[^"]+\/grid-film\.vtt" srcLang="en" label="English" default=""\/>$/);
    // the file's caption in Notion names it in the player's menu
    // (its address ends in its name, made safe; its language goes with it as srcLang)
    expect(tracks[1]).toMatch(/^<track kind="captions" src="\/media\/[^"]+\/grid-film-fr\.vtt" srcLang="fr" label="Fran\u00e7ais, sous-titres"\/>$/);
    // the caption files are the film's, not files to download
    expect(html).not.toMatch(/class="n-file"[^>]*>(?:(?!<\/a>).)*grid-film/);
    expect(html.match(/class="n-file"/g)).toHaveLength(1);
  });

  it("leaves a caption file that follows no film of its own a file to download", () => {
    const block = (id: string, type: string, payload: object) =>
      ({ id, type, [type]: { caption: [], media: { owner: "block", id, field: "block", v: "1" }, ...payload } }) as unknown as ReadBlock;
    const draw = (blocks: ReadBlock[]) => renderToStaticMarkup(<NotionBody blocks={blocks} ctx={makeContext(blocks, () => undefined, labels)} />);
    const captions = block("c", "file", { source: "file", name: "talk.vtt" });
    // on its own, after words
    expect(draw([block("p", "paragraph", { rich_text: [] }), captions])).toContain('class="n-file"');
    // after a YouTube film, whose own player has its captions
    const youtube = block("y", "video", { source: "external", external: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" });
    expect(draw([youtube, captions])).toContain('class="n-file"');
    // and after a sound: a browser shows no captions for one (its transcript is words under it)
    const sound = block("a", "audio", { source: "file", name: "hum.ogg" });
    const drawn = draw([sound, captions]);
    expect(drawn).toContain('class="n-file"');
    expect(drawn).not.toContain("<track");
    // a film's addressed file (not YouTube's or Vimeo's) takes them, as an upload does
    const linked = block("v", "video", { source: "external", external: "https://example.com/talk.webm" });
    const address = "https://example.com/files/talk.cy.vtt?sig=1";
    const external = block("x", "file", { source: "external", external: address, name: null, media: { owner: "block", id: "x", field: "block", v: "1", external: address } });
    const both = draw([linked, external]);
    expect(both).toMatch(/<track kind="captions" src="\/media\/[^"]+\/talk-cy\.vtt" srcLang="cy" label="Welsh" default=""\/>/);
    expect(both).not.toContain('class="n-file"');
  });

  it("draws tables, columns, bookmarks and synced blocks", () => {
    expect(html).toContain('<div class="n-table-wrap" role="region" aria-label="Table (scrolls sideways on a small screen)" tabindex="0">');
    expect(html).toContain('<th scope="col">Part</th>');
    expect(html).toContain('style="flex:0.5 1 0%"');
    expect(html).toContain('<a href="https://www.notion.com/" target="_blank" rel="noopener noreferrer" class="n-bookmark">');
    expect(html).toContain("Synced words, kept in step across notes.");
  });

  it("leaves out what it cannot draw, rather than half-drawing it", () => {
    expect(html).not.toContain("Not drawn");
  });

  it("starts with a paragraph, for the drop cap", () => {
    expect(html.startsWith('<div class="fn-prose" data-font="default"><p class="n-block">Every site')).toBe(true);
  });
});

describe("code", () => {
  it("draws its language, a copy button and the code, plain until highlighted", () => {
    const plain = renderToStaticMarkup(<CodeFigure code="a < b" language="css" labels={{ copy: "Copy", copied: "Copied", failed: "Select and copy" }} html={null} />);
    expect(plain).toContain('<span class="n-code-lang">css</span>');
    expect(plain).toContain(">Copy</button>");
    expect(plain).toContain("<code>a &lt; b</code>");
  });

  it("highlights on the server", async () => {
    const actual = await vi.importActual<typeof import("./CodeBlock")>("./CodeBlock");
    const element = await actual.CodeBlock({ code: "const x = 1", language: "typescript", labels: { copy: "Copy", copied: "Copied", failed: "x" } });
    expect(renderToStaticMarkup(element)).toContain('class="shiki field-notes"');
    expect(CodeBlock).toBeTypeOf("function");
  });
});
