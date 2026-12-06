/** The one way markup made by the site goes into the page unescaped. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { madeHere } from "@/lib/html/markup";
import { Markup } from "./Markup";

describe("Markup", () => {
  it("writes its markup in as markup, not as text", () => {
    expect(renderToStaticMarkup(<Markup as="div" html={madeHere("<b>bold</b> &amp; plain")} />)).toBe("<div><b>bold</b> &amp; plain</div>");
  });

  it("draws the element it is asked for, with the props it is given", () => {
    expect(renderToStaticMarkup(<Markup as="span" className="ink" aria-hidden="true" data-ground="winter" html={madeHere("<i></i>")} />)).toBe(
      '<span class="ink" aria-hidden="true" data-ground="winter"><i></i></span>',
    );
  });

  it("carries a script's or a style sheet's text through untouched", () => {
    const json = madeHere('{"a":"<\\u002fscript>"}');
    expect(renderToStaticMarkup(<Markup as="script" type="application/ld+json" html={json} />)).toBe(
      `<script type="application/ld+json">${json}</script>`,
    );
    expect(renderToStaticMarkup(<Markup as="style" html={madeHere("a > b { color: red }")} />)).toBe("<style>a > b { color: red }</style>");
  });
});
