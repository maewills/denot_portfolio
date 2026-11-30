import { describe, expect, it } from "vitest";

import type { FieldNote } from "@/lib/notion/posts";
import {
  featuredFirst,
  findNote,
  firstBySlug,
  formatDate,
  isLive,
  isoDate,
  liveNotes,
  neighbours,
  readingMinutes,
  taggedWith,
  tags,
  urlForNotionId,
} from "./select";

let n = 0;
const note = (over: Partial<FieldNote> = {}): FieldNote => {
  n++;
  return {
    id: `0000000${n}-0000-0000-0000-000000000000`,
    title: `Note ${n}`,
    slug: `note-${n}`,
    description: "",
    created: `2026-01-0${(n % 9) + 1}T00:00:00.000Z`,
    lastEdited: "2026-11-27T10:00:00.000Z",
    tags: [],
    featured: false,
    font: "default",
    fullWidth: false,
    ...over,
  };
};

describe("isLive", () => {
  const now = new Date("2026-11-28T12:00:00Z");
  it("shows an undated note, and one dated today or before", () => {
    expect(isLive({}, now)).toBe(true);
    expect(isLive({ date: "2026-11-28" }, now)).toBe(true);
    expect(isLive({ date: "2026-11-01" }, now)).toBe(true);
  });
  it("holds a note back until its day, or its minute", () => {
    expect(isLive({ date: "2026-11-29" }, now)).toBe(false);
    expect(isLive({ date: "2026-11-28T13:00:00.000+00:00" }, now)).toBe(false);
    expect(isLive({ date: "2026-11-28T13:00:00.000+02:00" }, now)).toBe(true);
  });
});

describe("liveNotes", () => {
  it("lists live notes newest first, and leaves out the scheduled", () => {
    const a = note({ date: "2026-10-31" });
    const b = note({ date: "2026-11-20" });
    const future = note({ date: "2099-01-01" });
    const undated = note({ created: "2026-11-25T00:00:00.000Z" });
    expect(liveNotes([a, b, future, undated], new Date("2026-11-28")).map((x) => x.id)).toEqual([undated.id, b.id, a.id]);
  });

  it("gives an address to the older of two notes that share it", () => {
    const old = note({ slug: "same", created: "2026-01-01T00:00:00.000Z" });
    const young = note({ slug: "same", created: "2026-06-01T00:00:00.000Z" });
    expect(firstBySlug([young, old])).toEqual([old]);
  });

  it("finds a live note by its address only", () => {
    const future = note({ slug: "later", date: "2099-01-01" });
    expect(findNote([future], "later")).toBeUndefined();
    expect(findNote([note({ slug: "now" })], "now")?.slug).toBe("now");
  });
});

describe("featuredFirst", () => {
  it("puts featured notes first, by Feature Block, the rest as they came", () => {
    const plain = note();
    const second = note({ featured: true, featureBlock: 2 });
    const first = note({ featured: true, featureBlock: 1 });
    expect(featuredFirst([plain, second, first]).map((x) => x.id)).toEqual([first.id, second.id, plain.id]);
  });
});

describe("tags", () => {
  const notes = [
    note({ tags: [{ name: "Design", color: "purple" }, { name: "Process", color: "orange" }] }),
    note({ tags: [{ name: "Process", color: "orange" }] }),
  ];
  it("counts each tag once by its address, alphabetically", () => {
    expect(tags(notes).map((t) => [t.name, t.slug, t.count])).toEqual([
      ["Design", "design", 1],
      ["Process", "process", 2],
    ]);
  });
  it("finds the notes under a tag", () => {
    expect(taggedWith(notes, "process")?.notes).toHaveLength(2);
    expect(taggedWith(notes, "nothing")).toBeUndefined();
  });
});

describe("addresses and order", () => {
  it("turns a Notion page link into the note's address", () => {
    const a = note({ id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", slug: "linked" });
    expect(urlForNotionId([a], "aaaaaaaabbbbccccddddeeeeeeeeeeee")).toBe("/field-notes/linked");
    expect(urlForNotionId([a], "ffffffffffffffffffffffffffffffff")).toBeUndefined();
  });
  it("gives the newer and the older note either side", () => {
    const [x, y, z] = [note({ slug: "x" }), note({ slug: "y" }), note({ slug: "z" })];
    expect(neighbours([x, y, z], "y")).toEqual([x, z]);
    expect(neighbours([x, y, z], "x")).toEqual([undefined, y]);
  });
});

describe("words", () => {
  it("prints the day as written in Notion, whatever the zone", () => {
    expect(formatDate("2026-10-31")).toBe("31 October 2026");
    expect(formatDate("2026-11-14T23:30:00.000-05:00")).toBe("14 November 2026");
    expect(isoDate("2026-10-31")).toBe("2026-10-31");
    expect(isoDate("2026-11-14T16:00:00.000+00:00")).toBe("2026-11-14T16:00:00.000Z");
  });
  it("reads at 230 words a minute, never under one", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("word ".repeat(690))).toBe(3);
  });
});
