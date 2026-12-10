/**
 * Equations drawn on the server as MathML (src/components/field-notes/blocks/Equation.tsx):
 * inline within words, set apart as a block, and a malformed one shown as
 * its source rather than breaking the page.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BlockEquation, InlineEquation } from "./Equation";

describe("InlineEquation", () => {
  it("draws the expression as inline MathML in a span", () => {
    const html = renderToStaticMarkup(<InlineEquation expression="\frac{1}{2}" />);
    expect(html).toMatch(/^<span class="n-equation-inline">/);
    expect(html).toContain("<mfrac><mn>1</mn><mn>2</mn></mfrac>");
    expect(html).not.toContain('display="block"');
  });

  it("shows a malformed expression as its source, without throwing", () => {
    const html = renderToStaticMarkup(<InlineEquation expression="\frac{1}{" />);
    expect(html).toContain('class="katex-error"');
    expect(html).toContain(">\\frac{1}{</span>");
  });
});

describe("BlockEquation", () => {
  it("draws the expression as display MathML in a div", () => {
    const html = renderToStaticMarkup(<BlockEquation expression="E = mc^2" />);
    expect(html).toMatch(/^<div class="n-equation">/);
    expect(html).toContain('<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">');
    expect(html).toContain("<msup><mi>c</mi><mn>2</mn></msup>");
  });

  it("escapes markup written in the expression", () => {
    const html = renderToStaticMarkup(<BlockEquation expression="a<b" />);
    expect(html).toContain("<mo>&lt;</mo>");
    expect(html).not.toContain("<b>");
  });
});
