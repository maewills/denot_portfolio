/**
 * Words that may run to several paragraphs (src/components/case-study/Paragraphs.tsx):
 * one <p> for each, split at blank lines.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Paragraphs } from "./Paragraphs";

const draw = (text: string, className?: string) => renderToStaticMarkup(<Paragraphs text={text} className={className} />);

describe("Paragraphs", () => {
  it("draws one paragraph for words with no blank line, a single line break kept inside it", () => {
    expect(draw("One line\nand the next")).toBe("<p>One line\nand the next</p>");
  });

  it("splits at blank lines, however many, trimming each paragraph", () => {
    expect(draw("  First.  \n\nSecond.\n\n\n\nThird.\n")).toBe("<p>First.</p><p>Second.</p><p>Third.</p>");
  });

  it("drops paragraphs that are only space, and draws nothing for no words", () => {
    expect(draw("A\n\n   \n\nB")).toBe("<p>A</p><p>B</p>");
    expect(draw("")).toBe("");
    expect(draw("\n\n  \n\n")).toBe("");
  });

  it("gives every paragraph the class", () => {
    expect(draw("A\n\nB", "lede")).toBe('<p class="lede">A</p><p class="lede">B</p>');
  });

  it("escapes the words", () => {
    expect(draw("<b>bold</b>")).toBe("<p>&lt;b&gt;bold&lt;/b&gt;</p>");
  });
});
