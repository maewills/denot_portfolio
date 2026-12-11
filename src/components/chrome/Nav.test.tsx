/**
 * The nav as the server draws it. Behind the site's rewrites (next.config.ts)
 * a prerendered page's path on the server need not be "/" (Next.js's
 * usePathname docs); on denot.app the home page's was not, its Intro link
 * came out as "/#intro" where the browser drew "#intro", hydration failed,
 * and React's redraw of <html> took the visitor's season away. The home page
 * now tells the nav where it is.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";

const where = vi.hoisted(() => ({ path: "/" as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => where.path }));
// the nav's entrance is GSAP's, and none of these tests watch it
vi.mock("@/lib/gsap", () => ({ gsap: { context: () => ({ revert() {} }) } }));
vi.mock("@/lib/analytics", () => ({ EVENTS: {}, track: vi.fn() }));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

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

  it("puts the Festive lightbulb on the home page only, where the Festive pieces are", () => {
    const bulb = (home: boolean) => renderToStaticMarkup(<Nav words={DEFAULT_COPY} home={home} />).includes("data-festive-button");
    expect(bulb(true)).toBe(true);
    for (const path of ["/about", "/work", "/field-notes", "/field-notes/haunting-the-grid"]) {
      where.path = path;
      expect(bulb(false), path).toBe(false);
    }
  });

  it("gives the lightbulb a landmark of its own, outside the nav, so a screen reader's list of the page's parts has it", () => {
    where.path = "/";
    const page = new DOMParser().parseFromString(renderToStaticMarkup(<Nav words={DEFAULT_COPY} home />), "text/html");
    const aside = page.querySelector("[data-festive-button]")!.closest("aside")!;
    expect(aside.getAttribute("aria-label")).toBe(DEFAULT_COPY["nav.season.festive"]);
    expect(aside.closest("nav")).toBeNull();
  });
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("the phone menu", () => {
  let mounted: Root | null = null;
  const root = document.documentElement;

  /** The nav on About (or the home page), with the page beneath it. */
  function open(home = false, still = false) {
    where.path = home ? "/" : "/about";
    window.matchMedia = ((query: string) => ({
      matches: still && query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
    const host = document.body.appendChild(document.createElement("div"));
    const main = document.body.appendChild(document.createElement("main"));
    mounted = createRoot(host);
    act(() => mounted!.render(<Nav words={DEFAULT_COPY} home={home} />));
    const button = host.querySelector<HTMLButtonElement>('button[aria-controls="nav-menu"]')!;
    act(() => button.click());
    return { host, main, button };
  }

  afterEach(() => {
    act(() => mounted?.unmount());
    mounted = null;
    document.body.innerHTML = "";
    root.removeAttribute("style");
  });

  it("is a contents page: the four chapters in order, the page the reader is on marked", () => {
    const { button } = open();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.getAttribute("aria-label")).toBe(DEFAULT_COPY["nav.menu.close"]);
    const menu = document.getElementById("nav-menu")!;
    expect(menu.querySelector("h2")!.textContent).toBe(DEFAULT_COPY["nav.menu.contents"]);
    const chapters = [...menu.querySelectorAll("ol > li > a")];
    expect(chapters.map((a) => a.textContent)).toEqual(["Intro", "Work", "About", "Field Notes"]);
    expect(chapters.map((a) => a.getAttribute("href"))).toEqual(["/#intro", "/work", "/about", "/field-notes"]);
    expect(chapters.filter((a) => a.getAttribute("aria-current") === "page").map((a) => a.textContent)).toEqual(["About"]);
    // a floral sprig in each of its four corners, drawn and not read out
    const corners = [...menu.querySelectorAll(".nav-menu-corner")];
    expect(corners.map((c) => c.className.replace("nav-menu-corner ", ""))).toEqual([
      "nav-menu-corner-tl",
      "nav-menu-corner-tr",
      "nav-menu-corner-br",
      "nav-menu-corner-bl",
    ]);
    for (const corner of corners) expect(corner.getAttribute("aria-hidden")).toBe("true");
    // the season picker is not on it but in the bar, the nav's only one, just
    // before the menu button; Festive is not in it either, but in the corner
    expect(menu.querySelector("[data-season-controls]")).toBeNull();
    const pickers = [...document.querySelectorAll("nav [data-season-controls]")];
    expect(pickers.map((el) => el.getAttribute("data-season-controls"))).toEqual(["nav"]);
    expect(pickers[0].compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(pickers[0].parentElement!.className).not.toMatch(/\bhidden\b/);
    expect(menu.querySelector("[data-festive-button]")).toBeNull();
  });

  it("holds the page beneath it still and out of reach, the home page's Festive lightbulb too, until it closes", () => {
    const { main, button } = open(true);
    expect(root.dataset.menu).toBe("open");
    expect(root.style.overflow).toBe("hidden");
    expect(main.hasAttribute("inert")).toBe(true);
    // the lightbulb's landmark, and so the lightbulb in it
    expect(document.querySelector("[data-festive-button]")!.closest("aside")!.hasAttribute("inert")).toBe(true);
    expect(document.querySelector("nav")!.closest("[inert]")).toBeNull();

    vi.useFakeTimers();
    act(() => button.click());
    expect(root.dataset.menu).toBeUndefined();
    expect(root.style.overflow).toBe("");
    // only the sheet, fading out (globals.css, "The phone menu"), out of reach
    const sheet = document.getElementById("nav-menu")!;
    expect(sheet.hasAttribute("data-leaving")).toBe(true);
    expect([...document.querySelectorAll("[inert]")]).toEqual([sheet]);
    act(() => vi.advanceTimersByTime(200));
    expect(document.getElementById("nav-menu")).toBeNull();
    expect(document.querySelectorAll("[inert]")).toHaveLength(0);
    vi.useRealTimers();
  });

  it("is taken out at once, with no fade, for a visitor who asks for less motion", () => {
    const { button } = open(false, true);
    const sheet = document.getElementById("nav-menu")!;
    expect(sheet.hasAttribute("data-leaving")).toBe(false);
    act(() => button.click());
    expect(document.getElementById("nav-menu")).toBeNull();
  });

  it("closes with Escape, handing the keyboard back to its button", () => {
    const { button } = open();
    act(() => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
    expect(root.dataset.menu).toBeUndefined();
  });

  it("closes as a chapter is chosen", () => {
    const { button } = open();
    const work = [...document.querySelectorAll<HTMLAnchorElement>("#nav-menu a")].find((a) => a.textContent === "Work")!;
    // the link itself is the browser's to follow
    work.addEventListener("click", (event) => event.preventDefault());
    act(() => work.click());
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(root.dataset.menu).toBeUndefined();
  });
});

describe("the bar's background", () => {
  let mounted: Root | null = null;
  afterEach(() => {
    act(() => mounted?.unmount());
    mounted = null;
    document.body.innerHTML = "";
    window.scrollY = 0;
  });

  function mount() {
    where.path = "/about";
    window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    const host = document.body.appendChild(document.createElement("div"));
    mounted = createRoot(host);
    act(() => mounted!.render(<Nav words={DEFAULT_COPY} home={false} />));
    return host.querySelector("nav")!;
  }

  it("is clear at the top, and filled once the page scrolls", () => {
    const nav = mount();
    expect(nav.style.backgroundColor).toBe("transparent");
    act(() => {
      window.scrollY = 300;
      window.dispatchEvent(new Event("scroll"));
    });
    expect(nav.style.backgroundColor).toBe("var(--nav-bg)");
  });

  it("is filled at once on a page already scrolled when it hydrates, with no scroll after", () => {
    window.scrollY = 900;
    expect(mount().style.backgroundColor).toBe("var(--nav-bg)");
  });
});
