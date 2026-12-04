/**
 * The nav as the server draws it. Behind the site's rewrites (next.config.ts)
 * a prerendered page's path on the server need not be "/" (Next.js's
 * usePathname docs); on denot.app the home page's was not, its Intro link
 * came out as "/#intro" where the browser drew "#intro", hydration failed,
 * and React's redraw of <html> took the visitor's season away. The home page
 * now tells the nav where it is.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

const where = vi.hoisted(() => ({ path: "/" as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => where.path }));
// animation runs in effects, which a server render never reaches
vi.mock("@/lib/gsap", () => ({ gsap: {} }));

import { Nav } from "./Nav";

/** The desktop links' addresses and which is current, as served. */
function served(home: boolean) {
  const html = renderToStaticMarkup(<Nav words={DEFAULT_COPY} home={home} />);
  const doc = new DOMParser().parseFromString(html, "text/html");
  // the menu is closed, so these are the desktop links (the logo aside)
  const links = [...doc.querySelectorAll("nav a:not([data-nav-logo])")];
  return {
    hrefs: links.map((a) => a.getAttribute("href")),
    current: links.filter((a) => a.getAttribute("aria-current") === "page").map((a) => a.textContent),
  };
}

beforeEach(() => {
  where.path = "/";
});

describe("the nav, as served", () => {
  it("on the home page links to its sections by their hash, whatever path the server is given", () => {
    for (const path of ["/", "/index", null, "/ingest/e"]) {
      where.path = path;
      expect(served(true), String(path)).toEqual({ hrefs: ["#intro", "/work", "/about", "/field-notes"], current: [] });
    }
  });

  it("anywhere else leads back to the home page's sections, and marks the page it is on", () => {
    where.path = "/about";
    expect(served(false)).toEqual({ hrefs: ["/#intro", "/work", "/about", "/field-notes"], current: ["About"] });
    where.path = "/field-notes/haunting-the-grid";
    expect(served(false).current).toEqual(["Field Notes"]);
  });
});
