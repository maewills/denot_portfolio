/**
 * The skip link: the first thing the keyboard reaches on every page, a plain
 * link past the nav to the page's main landmark (WCAG 2.4.1).
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MAIN_ID, SkipLink } from "./SkipLink";

describe("SkipLink", () => {
  it("is a plain link to the main landmark, in its slot's words", () => {
    const html = renderToStaticMarkup(<SkipLink label="Skip to content" />);
    expect(html).toBe(`<a href="#${MAIN_ID}" class="skip-link">Skip to content</a>`);
  });

  it("goes to an id every main landmark carries, so it leads somewhere on every page", () => {
    expect(MAIN_ID).toBe("main");
    const src = path.join(process.cwd(), "src");
    const files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx") && !f.includes(".test."));
    const mains = files.flatMap((file) =>
      [...readFileSync(path.join(src, file), "utf8").matchAll(/<main\b[^>]*>/g)].map(([tag]) => ({ file, tag })),
    );
    // the home page, a page in the frame, a case study, the link-in-bio page and a legal page (or the 404)
    expect(mains.length).toBeGreaterThanOrEqual(5);
    expect(mains.filter(({ tag }) => !tag.includes("id={MAIN_ID}"))).toEqual([]);
  });
});
