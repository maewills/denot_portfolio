/**
 * Holding the page under a sheet (the phone menu): it stops scrolling, and
 * everything but the sheet is out of reach until it lets go.
 */
import type Lenis from "lenis";
import { afterEach, describe, expect, it, vi } from "vitest";

import { holdPage, setSmoothScroll } from "./page-hold";

/** A page: a skip link, a header holding the sheet, the main page, a footer, a script and a pop-up. */
function page() {
  document.body.innerHTML = `
    <a id="skip" href="#main">Skip</a>
    <div id="app">
      <header id="header"><nav id="sheet"><a href="/">Home</a></nav><div id="beside"></div></header>
      <main id="main"><button>Behind</button></main>
      <footer id="footer"></footer>
    </div>
    <script id="script"></script>
    <div id="popup"></div>`;
  return (id: string) => document.getElementById(id)!;
}

const inert = (el: Element) => el.hasAttribute("inert");

afterEach(() => {
  setSmoothScroll(null);
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("style");
});

describe("holding the page under a sheet", () => {
  it("puts everything but the sheet and what holds it out of reach, and gives it all back", () => {
    const $ = page();
    const release = holdPage($("sheet"));
    for (const id of ["skip", "beside", "main", "footer", "popup"]) expect(inert($(id)), id).toBe(true);
    for (const id of ["sheet", "header", "app"]) expect(inert($(id)), id).toBe(false);
    // what draws nothing is left alone
    expect(inert($("script"))).toBe(false);

    release();
    expect(document.querySelectorAll("[inert]")).toHaveLength(0);
  });

  /** The page as wide as the window, less a scroll bar `bar` px wide. */
  const scrollBar = (bar: number) => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(window.innerWidth - bar);
  };

  it("stops the page scrolling, keeping a desktop scroll bar's room, and lets it scroll again", () => {
    const $ = page();
    scrollBar(15);
    document.documentElement.style.overflow = "auto";
    const release = holdPage($("sheet"));
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.documentElement.style.scrollbarGutter).toBe("stable");
    release();
    expect(document.documentElement.style.overflow).toBe("auto");
    expect(document.documentElement.style.scrollbarGutter).toBe("");
  });

  it("keeps no room for a phone's scroll bar, which is drawn over the page", () => {
    const $ = page();
    scrollBar(0);
    holdPage($("sheet"));
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.documentElement.style.scrollbarGutter).toBe("");
  });

  it("stops the smooth scroller too, and starts it again", () => {
    const $ = page();
    const lenis = { stop: vi.fn(), start: vi.fn() };
    setSmoothScroll(lenis as unknown as Lenis);
    const release = holdPage($("sheet"));
    expect(lenis.stop).toHaveBeenCalledOnce();
    expect(lenis.start).not.toHaveBeenCalled();
    release();
    expect(lenis.start).toHaveBeenCalledOnce();
  });

  it("starts again the scroller it stopped, even when another has been registered since", () => {
    const $ = page();
    const first = { stop: vi.fn(), start: vi.fn() };
    const second = { stop: vi.fn(), start: vi.fn() };
    setSmoothScroll(first as unknown as Lenis);
    const release = holdPage($("sheet"));
    setSmoothScroll(second as unknown as Lenis);
    release();
    expect(first.start).toHaveBeenCalledOnce();
    expect(second.start).not.toHaveBeenCalled();
  });

  it("leaves what was already out of reach as it was", () => {
    const $ = page();
    $("popup").setAttribute("inert", "");
    holdPage($("sheet"))();
    expect(inert($("popup"))).toBe(true);
    expect(inert($("main"))).toBe(false);
  });

  it("lets go once, however often it is told to", () => {
    const $ = page();
    const lenis = { stop: vi.fn(), start: vi.fn() };
    setSmoothScroll(lenis as unknown as Lenis);
    const release = holdPage($("sheet"));
    release();
    // something else made inert since is not this hold's to undo
    $("main").setAttribute("inert", "");
    release();
    expect(inert($("main"))).toBe(true);
    expect(lenis.start).toHaveBeenCalledOnce();
  });
});
