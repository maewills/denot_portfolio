/**
 * A Work row's page body read as its work's story (./work-body.ts): which
 * heading starts which part, what counts as a line, the Proof's figure, and
 * what is left out.
 */
import { describe, expect, it } from "vitest";

import type { ReadBlock } from "@/lib/notion/blocks";
import { readWorkBody, workSaysAnything } from "./work-body";

type Run = { plain_text: string; annotations?: { bold?: boolean } };

let n = 0;
const block = (type: string, runs: Run[], children?: ReadBlock[]): ReadBlock =>
  ({ id: `b${++n}`, type, [type]: { rich_text: runs }, ...(children ? { children, has_children: true } : {}) }) as unknown as ReadBlock;
const plain = (text: string): Run[] => [{ plain_text: text }];

const p = (text: string) => block("paragraph", plain(text));
const h2 = (text: string, children?: ReadBlock[]) => block("heading_2", plain(text), children);
const li = (text: string) => block("bulleted_list_item", plain(text));
const ni = (text: string) => block("numbered_list_item", plain(text));

describe("readWorkBody", () => {
  it("reads a body written as the case study reads, as Sea-Buddies' is", () => {
    const body = readWorkBody([
      p("Sea-Buddies is a browser toy."),
      h2("The problem"),
      p("A sign-up gift is usually a PDF nobody opens."),
      h2("What I did"),
      p("I designed and built a small, complete world."),
      h2("Decisions"),
      li("The ritual is the game."),
      li("No account, no sign-in."),
      h2("The proof"),
      block("paragraph", [{ plain_text: "4", annotations: { bold: true } }, { plain_text: " kit packets, added in order" }]),
      h2("What came of it"),
      li("A tiny world to enter."),
      h2("Field notes"),
      li("Twenty accessories."),
      h2("What's next"),
      p("More creatures for the tank."),
      h2("Built with"),
      li("Vite"),
      li("Suno"),
    ]);
    expect(body).toEqual({
      intro: ["Sea-Buddies is a browser toy."],
      parts: {
        problem: ["A sign-up gift is usually a PDF nobody opens."],
        did: ["I designed and built a small, complete world."],
        decisions: ["The ritual is the game.", "No account, no sign-in."],
        proof: ["4 kit packets, added in order"],
        outcomes: ["A tiny world to enter."],
        notes: ["Twenty accessories."],
        next: ["More creatures for the tank."],
        stack: ["Vite", "Suno"],
      },
      proof: { figure: "4", caption: "kit packets, added in order" },
    });
    expect(workSaysAnything(body)).toBe(true);
  });

  it("knows a heading whatever its level, case, apostrophe or closing colon", () => {
    const body = readWorkBody([
      block("heading_1", plain("WHAT I DID:")),
      li("one"),
      block("heading_3", plain("What I’d do next.")),
      p("two"),
      h2("  outcomes  "),
      ni("three"),
      h2("Key decisions"),
      li("four"),
      h2("Approach"),
      li("five"),
      h2("Stack"),
      li("six"),
    ]);
    expect(body.parts).toEqual({ did: ["one", "five"], next: ["two"], outcomes: ["three"], decisions: ["four"], stack: ["six"] });
  });

  it("takes paragraphs, list items, to-dos, quotes and callouts as lines, and nothing else", () => {
    const body = readWorkBody([
      h2("What I did"),
      p("a paragraph"),
      li("a bullet"),
      ni("a number"),
      block("to_do", plain("a to-do")),
      block("quote", plain("a quote")),
      block("callout", plain("a callout")),
      block("code", plain("const code = true")),
      block("image", []),
      block("divider", []),
    ]);
    expect(body.parts.did).toEqual(["a paragraph", "a bullet", "a number", "a to-do", "a quote", "a callout"]);
  });

  it("reads a toggle heading's own children as its part's lines", () => {
    const body = readWorkBody([h2("What came of it", [li("hidden in the toggle"), p("and this")]), li("and after it")]);
    expect(body.parts.outcomes).toEqual(["hidden in the toggle", "and this", "and after it"]);
  });

  it("leaves out words under a heading it does not know, until the next it does", () => {
    const body = readWorkBody([p("intro"), h2("Private notes"), p("not for the site"), li("nor this"), h2("The problem"), p("shown")]);
    expect(body).toEqual({ intro: ["intro"], parts: { problem: ["shown"] } });
  });

  it("leaves a part out when its heading has nothing under it, and empty lines out", () => {
    const body = readWorkBody([h2("The problem"), p("   "), h2("What I did"), p(""), h2("Built with")]);
    expect(body).toEqual({ intro: [], parts: {} });
    expect(workSaysAnything(body)).toBe(false);
    expect(workSaysAnything(readWorkBody([]))).toBe(false);
  });

  it("reads plain text: runs joined, spaces collapsed, no em dashes", () => {
    const body = readWorkBody([block("paragraph", [{ plain_text: "Made  by " }, { plain_text: "hand", annotations: { bold: true } }, { plain_text: " \u2014 slowly.\n" }])]);
    expect(body.intro).toEqual(["Made by hand, slowly."]);
  });

  it("splits the Proof's first line into its bold figure and the caption", () => {
    expect(readWorkBody([h2("The proof"), p("No figure, just words")]).proof).toEqual({ caption: "No figure, just words" });
    expect(
      readWorkBody([h2("Proof"), block("paragraph", [{ plain_text: "234", annotations: { bold: true } }, { plain_text: "k", annotations: { bold: true } }, { plain_text: " readers" }]), p("second line")]).proof,
    ).toEqual({ figure: "234k", caption: "readers" });
    expect(readWorkBody([h2("The proof"), block("paragraph", [{ plain_text: "100%", annotations: { bold: true } }])]).proof).toEqual({ figure: "100%", caption: "" });
    expect(readWorkBody([h2("The problem"), p("none")]).proof).toBeUndefined();
  });
});
