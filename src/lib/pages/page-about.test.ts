import { describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy } from "@/lib/copy/slots";
import { makeT } from "@/lib/copy/words";
import { PERSON, PROFILES } from "@/lib/site/person";
import { ABOUT_PAGE } from "./page-about";
import type { NewBlock } from "./body-blocks";
import type { PageBody, PageEntry, PageLine, PageSection } from "./page-lines";

const line = (text: string, item = false): PageLine => ({ text, item });
const entry = (name: string, ...lines: string[]): PageEntry => ({ name, lines: lines.map((text) => line(text)) });
const section = (name: string, lines: PageLine[] = [], entries: PageEntry[] = []): PageSection => ({ name, lines, entries });
const body = (opening: PageLine[], ...sections: PageSection[]): PageBody => ({ opening: section("", opening), sections });
const textOf = (b: NewBlock) => (b[b.type] as { rich_text: { text: { content: string } }[] }).rich_text.map((r) => r.text.content).join("");
const code = (key: string) => (DEFAULT_COPY as Record<string, string>)[key];

describe("ABOUT_PAGE.words", () => {
  it("reads the opening's Job title and Roles lines, and the rest as the tagline", () => {
    const { slots, lists } = ABOUT_PAGE.words(body([line("Job title: Designer"), line("Roles: Founder, Builder · Artist"), line("First."), line("Second.")]), {});
    expect(slots["profile.jobTitle"]).toBe("Designer");
    expect(slots["profile.tagline"]).toBe("First.\n\nSecond.");
    expect(lists["profile.role"]).toBe(3);
    expect([slots["profile.role.1"], slots["profile.role.2"], slots["profile.role.3"]]).toEqual(["Founder", "Builder", "Artist"]);
  });

  it("reads In short as the description", () => {
    expect(ABOUT_PAGE.words(body([], section("Short bio", [line("One sentence.")])), {}).slots["profile.description"]).toBe("One sentence.");
  });

  it("reads a facet by its role: its Heading and Link lines as fields, its other lines as its whole body", () => {
    const role = code("profile.facet.1.role");
    const { slots, lists } = ABOUT_PAGE.words(body([], section("Facets", [], [entry(role.toUpperCase(), "Heading: New heading", "link text: Read more", "Para one.", "Para two.")])), {});
    expect(slots["profile.facet.1.role"]).toBe(role.toUpperCase());
    expect(slots["profile.facet.1.heading"]).toBe("New heading");
    expect(slots["profile.facet.1.more"]).toBe("Read more");
    expect(lists["profile.facet.1.body"]).toBe(2);
    expect(slots["profile.facet.1.body.2"]).toBe("Para two.");
  });

  it("matches a facet moved in the body to its own place", () => {
    const second = code("profile.facet.2.role");
    const { slots } = ABOUT_PAGE.words(body([], section(code("profile.ui.facets"), [], [entry(second, "Heading: Moved")])), {});
    expect(slots["profile.facet.2.heading"]).toBe("Moved");
    expect(slots["profile.facet.1.heading"]).toBeUndefined();
  });

  it("reads each named question with its answer, the whole list", () => {
    const { slots, lists } = ABOUT_PAGE.words(body([], section("FAQ", [], [entry("Why?", "Because.", "Really."), entry("", "orphan"), entry("Where?", "London.")])), {});
    expect(lists["profile.question"]).toBe(2);
    expect(slots["profile.question.1.q"]).toBe("Why?");
    expect(slots["profile.question.1.a"]).toBe("Because.\n\nReally.");
    expect(slots["profile.question.2.q"]).toBe("Where?");
    expect(slots["profile.question.3.q"]).toBeUndefined();
  });

  it("gives no question list when there are none", () => {
    expect(ABOUT_PAGE.words(body([]), {}).lists["profile.question"]).toBeUndefined();
  });

  it("reads Contact's list items as profiles, `Label (handle): note`, and ignores paragraphs", () => {
    const { slots } = ABOUT_PAGE.words(body([], section("Find me", [line("LinkedIn (in/new): Career", true), line("GitHub (x): a note to herself")])), {});
    expect(slots["profile.social.linkedin.label"]).toBe("LinkedIn");
    expect(slots["profile.social.linkedin.handle"]).toBe("in/new");
    expect(slots["profile.social.linkedin.note"]).toBe("Career");
    expect(slots["profile.social.github.handle"]).toBeUndefined();
  });

  it("reads a profile with no handle as its label alone", () => {
    const { slots } = ABOUT_PAGE.words(body([], section(code("profile.ui.facts.contact"), [line("Bluesky: Open web", true)])), {});
    expect(slots["profile.social.bluesky.label"]).toBe("Bluesky");
    expect(slots["profile.social.bluesky.handle"]).toBeUndefined();
    expect(slots["profile.social.bluesky.note"]).toBe("Open web");
  });

  it("reads the P.S. part: its lines as the postscript's line, its Link line as its link's words", () => {
    const { slots } = ABOUT_PAGE.words(body([], section("Postscript", [line("The notes are where it all goes."), line("Link text: Read them")])), {});
    expect(slots["profile.ui.ps.line"]).toBe("The notes are where it all goes.");
    expect(slots["profile.ui.ps.link"]).toBe("Read them");
    // the heading only names the part: the mark is its own Site Copy row's
    expect(slots["profile.ui.ps.mark"]).toBeUndefined();
  });

  it("knows the P.S. part by the mark Site Copy gives it, and leaves it as it was when the body says nothing there", () => {
    expect(ABOUT_PAGE.words(body([], section("N.B.", [line("Read on.")])), { "profile.ui.ps.mark": "N.B." }).slots["profile.ui.ps.line"]).toBe("Read on.");
    expect(ABOUT_PAGE.words(body([], section("P.S.")), {}).slots).toEqual({});
  });

  it("still reads a body written before it had a Contact part: its profiles under Elsewhere, matched by label", () => {
    const { slots } = ABOUT_PAGE.words(
      body([], section("Elsewhere", [line("GitHub (maewills): Code", true), line("Field Notes: Writing", true), line("Threads (maewills): Thoughts", true)])),
      {},
    );
    expect(slots["profile.social.github.note"]).toBe("Code");
    expect(slots["profile.social.threads.handle"]).toBe("maewills");
    // a line that names no profile is never taken for the profile in its place
    expect(slots["profile.social.linkedin.label"]).toBeUndefined();
    expect(Object.keys(slots).every((key) => key.startsWith("profile.social."))).toBe(true);
  });

  it("reads her About body as Notion has it today: the profiles under Elsewhere fill the box", () => {
    const { slots } = ABOUT_PAGE.words(
      body(
        [],
        section("Questions", [], [entry("Who?", "Her.")]),
        section("Elsewhere", [
          line("GitHub (maewills): Code, experiments and things built in the open", true),
          line("LinkedIn (in/maewills): Career, recommendations, and longer posts", true),
          line("Threads (maewills): Work in progress and passing thoughts", true),
          line("Bluesky (@maewills): Design, AI, and the open web", true),
        ]),
      ),
      {},
    );
    expect(slots["profile.social.linkedin.note"]).toBe("Career, recommendations, and longer posts");
    expect(slots["profile.social.bluesky.handle"]).toBe("@maewills");
    expect(slots["profile.ui.ps.line"]).toBeUndefined();
  });

  it("renames a profile in its place under Contact, never under Elsewhere", () => {
    const renamed = [line("Code shelf (octo): Things I make", true)];
    expect(ABOUT_PAGE.words(body([], section("Contact", renamed)), {}).slots["profile.social.github.label"]).toBe("Code shelf");
    expect(ABOUT_PAGE.words(body([], section("Elsewhere", renamed)), {}).slots).toEqual({});
  });

  it("takes the profiles from Contact once there is one, leaving Elsewhere's other lines alone", () => {
    const { slots } = ABOUT_PAGE.words(
      body([], section("Contact", [line("GitHub (octo): Code", true)]), section("Elsewhere", [line("LinkedIn (in/old): An old line", true)])),
      {},
    );
    expect(slots["profile.social.github.handle"]).toBe("octo");
    expect(Object.keys(slots).sort()).toEqual(["profile.social.github.handle", "profile.social.github.label", "profile.social.github.note"]);
  });

  it("leaves every slot as it was for an empty body", () => {
    expect(ABOUT_PAGE.words(body([]), {})).toEqual({ slots: {}, lists: {}, edited: {} });
  });
});

describe("ABOUT_PAGE.blocks", () => {
  const blocks = ABOUT_PAGE.blocks(makeT(resolveCopy({}, ABOUT_PAGE.slots)));
  const texts = blocks.map(textOf);

  it("opens with the Job title and Roles lines, then the tagline", () => {
    expect(texts[0]).toBe(`Job title: ${code("profile.jobTitle")}`);
    expect(texts[1]).toMatch(/^Roles: .+, .+/);
    expect(texts[2]).toBe(code("profile.tagline"));
  });

  it("names its parts as the page does, in order", () => {
    expect(blocks.filter((b) => b.type === "heading_2").map(textOf)).toEqual(["In short", "Contact", code("profile.ui.facets"), "Questions", "P.S."]);
  });

  it("writes a facet per role, a profile per bullet under Contact, and the postscript last", () => {
    expect(blocks.filter((b) => b.type === "heading_3").length).toBeGreaterThanOrEqual(PERSON.facets.length);
    expect(texts).toContain(`Heading: ${code("profile.facet.1.heading")}`);
    const contact = texts.indexOf("Contact");
    const bullets = blocks.map((b, i) => [b, i] as const).filter(([b]) => b.type === "bulleted_list_item");
    expect(bullets.slice(0, PROFILES.length).map(([b]) => textOf(b))).toContain("GitHub (maewills): Code, experiments and things built in the open");
    expect(bullets.slice(0, PROFILES.length).every(([, i]) => i > contact && i < texts.indexOf(code("profile.ui.facets")))).toBe(true);
    expect(bullets).toHaveLength(PROFILES.length);
    expect(texts.slice(-3)).toEqual(["P.S.", code("profile.ui.ps.line"), `Link: ${code("profile.ui.ps.link")}`]);
  });

  it("reads back to the same words", () => {
    // turn the written blocks into a body the way readPageBody would
    const opening: PageLine[] = [];
    const sections: PageSection[] = [];
    for (const b of blocks) {
      const text = textOf(b);
      const current = sections.at(-1);
      if (b.type === "heading_2") sections.push(section(text));
      else if (b.type === "heading_3") current!.entries.push(entry(text));
      else {
        const l = line(text, b.type === "bulleted_list_item");
        if (!current) opening.push(l);
        else if (current.entries.length) current.entries.at(-1)!.lines.push(l);
        else current.lines.push(l);
      }
    }
    const { slots } = ABOUT_PAGE.words({ opening: section("", opening), sections }, {});
    for (const key of ["profile.jobTitle", "profile.tagline", "profile.facet.1.heading", "profile.question.1.a", "profile.social.threads.handle", "profile.ui.ps.line", "profile.ui.ps.link"])
      expect(slots[key], key).toBe(code(key));
  });
});
