/** The layout leaves the error page's words here; the error page reads them back. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Words } from "@/lib/copy/words";
import { ErrorWords, useErrorWords } from "./ErrorWords";

function Reader() {
  return <p>{JSON.stringify(useErrorWords())}</p>;
}

describe("ErrorWords", () => {
  it("hands the layout's words down to whatever is drawn inside it", () => {
    const words: Words = { "error.title": "Something went bump" } as Words;
    expect(renderToStaticMarkup(<ErrorWords words={words}><Reader /></ErrorWords>)).toBe(
      `<p>${JSON.stringify(words).replace(/"/g, "&quot;")}</p>`,
    );
  });

  it("gives no words outside one, rather than failing", () => {
    expect(renderToStaticMarkup(<Reader />)).toBe("<p>{}</p>");
  });

  it("gives the nearest layout's words when one sits inside another", () => {
    const html = renderToStaticMarkup(
      <ErrorWords words={{ "error.title": "outer" } as Words}>
        <ErrorWords words={{ "error.title": "inner" } as Words}>
          <Reader />
        </ErrorWords>
      </ErrorWords>,
    );
    expect(html).toContain("inner");
    expect(html).not.toContain("outer");
  });
});
