/**
 * Notes as the index and the tag pages show them (src/components/field-notes/NoteShelf.tsx):
 * the first large and the rest in a grid, or all in the grid; one card, and
 * only one, fetched first; words of its own when there are no notes.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { makeT } from "@/lib/copy/words";
import type { FieldNote } from "@/lib/notion/rows";
import { NoteShelf } from "./NoteShelf";

const t = makeT({ "field-notes.card.more": "Read the note" });

const note = (n: number): FieldNote =>
  ({
    id: `id-${n}`,
    title: `Note ${n}`,
    slug: `note-${n}`,
    description: "",
    date: "2026-11-04",
    created: "2026-11-04",
    lastEdited: "2026-11-04",
    tags: [],
    featured: false,
    cover: { owner: "page", id: `p${n}`, field: "cover", v: "v1" },
    font: "default",
    fullWidth: false,
  }) as FieldNote;

function draw(notes: FieldNote[], featureFirst?: boolean) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<NoteShelf notes={notes} empty="Nothing here yet." featureFirst={featureFirst} t={t} />);
  return host;
}

const eager = (host: HTMLElement) => [...host.querySelectorAll('img[loading="eager"]')].map((img) => img.closest("a")!.getAttribute("href"));

describe("NoteShelf", () => {
  it("says its words when there are no notes", () => {
    const host = draw([]);
    expect(host.querySelector(".fn-empty p")!.textContent).toBe("Nothing here yet.");
    expect(host.querySelector(".fn-empty-mark")!.getAttribute("aria-hidden")).toBe("true");
    expect(host.querySelector("article")).toBeNull();
  });

  it("draws the first note large, fetched first, and the rest in the grid", () => {
    const host = draw([note(1), note(2), note(3)]);
    const feature = host.querySelectorAll(".fn-shelf > .fn-card-feature");
    expect(feature).toHaveLength(1);
    expect(feature[0].querySelector("h2")!.textContent).toBe("Note 1");
    expect([...host.querySelectorAll(".fn-grid > article")].map((a) => a.querySelector("h2")!.textContent)).toEqual(["Note 2", "Note 3"]);
    expect(host.querySelectorAll(".fn-grid .fn-card-feature")).toHaveLength(0);
    expect(eager(host)).toEqual(["/field-notes/note-1"]);
  });

  it("draws no grid for a single note", () => {
    const host = draw([note(1)]);
    expect(host.querySelector(".fn-card-feature")).not.toBeNull();
    expect(host.querySelector(".fn-grid")).toBeNull();
  });

  it("without a featured first note, puts every note in the grid and fetches the first of it first", () => {
    const host = draw([note(1), note(2)], false);
    expect(host.querySelector(".fn-card-feature")).toBeNull();
    expect([...host.querySelectorAll(".fn-grid > article")]).toHaveLength(2);
    expect(eager(host)).toEqual(["/field-notes/note-1"]);
  });
});
