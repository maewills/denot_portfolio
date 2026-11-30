import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

import { isCurrent, NAV_LINKS, navHref } from "./nav-links";

describe("the nav's links", () => {
  it("lead to the pages about Megan and her work, between the home page's intro and Field Notes", () => {
    expect(NAV_LINKS.map((l) => [l.href, DEFAULT_COPY[l.slot]])).toEqual([
      ["#intro", "Intro"],
      ["/work", "Work"],
      ["/about", "About"],
      ["/cv", "CV"],
      ["/field-notes", "Field Notes"],
    ]);
  });

  it("point at the home page's sections from any other page", () => {
    expect(navHref("/", "#intro")).toBe("#intro");
    expect(navHref(null, "#intro")).toBe("#intro");
    expect(navHref("/field-notes", "#intro")).toBe("/#intro");
    expect(navHref("/", "/work")).toBe("/work");
    expect(navHref("/field-notes/haunting-the-grid", "/field-notes")).toBe("/field-notes");
  });

  it("mark Field Notes as the current section on its pages", () => {
    expect(isCurrent("/field-notes", "/field-notes")).toBe(true);
    expect(isCurrent("/field-notes/tag/design", "/field-notes")).toBe(true);
    expect(isCurrent("/field-notes-old", "/field-notes")).toBe(false);
    expect(isCurrent("/", "#intro")).toBe(false);
    expect(isCurrent("/work/starboard", "/work")).toBe(true);
    expect(isCurrent("/about", "/about")).toBe(true);
    expect(isCurrent("/cv", "/work")).toBe(false);
  });
});
