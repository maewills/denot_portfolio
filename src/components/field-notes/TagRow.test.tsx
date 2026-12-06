/**
 * The tags notes are filed under (src/components/field-notes/TagRow.tsx):
 * each a link to its notes, in its Notion colour, with how many notes it has
 * said in words, and the tag a page is about marked as the current one.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { FiledTag } from "@/lib/field-notes/select";
import { makeT } from "@/lib/copy/words";
import { TagRow } from "./TagRow";

const t = makeT({
  "field-notes.tags.label": "Filed under",
  "field-notes.tags.count.one": "{count} lonely note",
  "field-notes.tags.count.other": "{count} notes in all",
});

const TAGS: FiledTag[] = [
  { name: "CSS", slug: "css", color: "orange", count: 3 },
  { name: "Ink & Paper", slug: "ink-paper", color: "default", count: 1 },
];

function draw(tags: FiledTag[], current?: string) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<TagRow tags={tags} current={current} t={t} />);
  return host;
}

describe("TagRow", () => {
  it("draws nothing when there are no tags", () => {
    expect(draw([]).innerHTML).toBe("");
  });

  it("is a navigation landmark named by its Notion words", () => {
    const nav = draw(TAGS).querySelector("nav")!;
    expect(nav.getAttribute("aria-label")).toBe("Filed under");
    expect(nav.className).toBe("fn-tag-row");
  });

  it("links each tag to its notes, in its colour", () => {
    const links = [...draw(TAGS).querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/field-notes/tag/css", "/field-notes/tag/ink-paper"]);
    expect(links[0].className).toBe("fn-tag fn-tag-link n-tag-orange");
    expect(links[1].className).toBe("fn-tag fn-tag-link n-tag-default");
    expect(links[1].firstChild!.textContent).toBe("Ink & Paper");
  });

  it("says each tag's count in words, one or many", () => {
    const counts = [...draw(TAGS).querySelectorAll(".fn-tag-count")];
    expect(counts.map((c) => c.textContent)).toEqual(["3", "1"]);
    expect(counts.map((c) => c.getAttribute("aria-label"))).toEqual(["3 notes in all", "1 lonely note"]);
  });

  it("marks only the current tag as the page", () => {
    const links = [...draw(TAGS, "ink-paper").querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("aria-current"))).toEqual([null, "page"]);
    expect([...draw(TAGS).querySelectorAll("[aria-current]")]).toHaveLength(0);
  });
});
