import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { isCurrent, NAV_LINKS, navHref } from "./nav-links";

describe("the nav's links", () => {
  it("keep the home page's links exactly as they were, with Field Notes added last", () => {
    expect(NAV_LINKS.map((l) => [l.href, DEFAULT_COPY[l.slot]])).toEqual([
      ["#intro", "Intro"],
      ["#work", "Selected Works"],
      ["#about", "About"],
      ["#experience-design", "Experience Design"],
      ["/field-notes", "Field Notes"],
    ]);
  });

  it("point at the home page's sections from any other page", () => {
    expect(navHref("/", "#work")).toBe("#work");
    expect(navHref(null, "#work")).toBe("#work");
    expect(navHref("/field-notes", "#work")).toBe("/#work");
    expect(navHref("/field-notes/haunting-the-grid", "/field-notes")).toBe("/field-notes");
  });

  it("mark Field Notes as the current section on its pages", () => {
    expect(isCurrent("/field-notes", "/field-notes")).toBe(true);
    expect(isCurrent("/field-notes/tag/design", "/field-notes")).toBe(true);
    expect(isCurrent("/field-notes-old", "/field-notes")).toBe(false);
    expect(isCurrent("/", "#intro")).toBe(false);
  });
});
