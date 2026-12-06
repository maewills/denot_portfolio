/**
 * `field_note_opened`, once per note shown (src/components/field-notes/FieldNoteTracker.tsx).
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const track = vi.hoisted(() => vi.fn());
vi.mock("@/lib/analytics", () => ({ EVENTS: { fieldNoteOpened: "field_note_opened" }, track }));

import { FieldNoteTracker } from "./FieldNoteTracker";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  track.mockReset();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
});

const show = (slug: string, tags: string[]) => act(() => root.render(<FieldNoteTracker slug={slug} tags={tags} />));

describe("FieldNoteTracker", () => {
  it("records the note opened, its tags joined, and draws nothing", () => {
    show("haunting-the-grid", ["CSS", "Grids"]);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("field_note_opened", { slug: "haunting-the-grid", tags: "CSS,Grids" });
    expect(host.innerHTML).toBe("");
  });

  it("records a note with no tags with none", () => {
    show("bare", []);
    expect(track).toHaveBeenCalledWith("field_note_opened", { slug: "bare", tags: "" });
  });

  it("records once for the same note drawn again, even with its tags in a new list", () => {
    show("a", ["CSS"]);
    show("a", ["CSS"]);
    expect(track).toHaveBeenCalledTimes(1);
  });

  it("records again when another note is shown", () => {
    show("a", ["CSS"]);
    show("b", ["CSS"]);
    show("b", ["Ink"]);
    expect(track.mock.calls.map(([, props]) => props)).toEqual([
      { slug: "a", tags: "CSS" },
      { slug: "b", tags: "CSS" },
      { slug: "b", tags: "Ink" },
    ]);
  });
});
