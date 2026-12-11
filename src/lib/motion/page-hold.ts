import type Lenis from "lenis";

/**
 * Holding the page still under a sheet laid over it, as the phone menu is
 * (src/components/chrome/Nav.tsx): the page stops scrolling, and everything outside
 * the sheet is put out of reach (inert), so neither a finger, a mouse wheel
 * nor the Tab key gets behind it. Letting go puts everything back as it was.
 */

/** The smooth scroller (SmoothScroll.tsx), when there is one: a hold stops it too. */
let smooth: Lenis | null = null;

/** SmoothScroll hands its Lenis over here as it starts, and takes it back as it stops. */
export function setSmoothScroll(lenis: Lenis | null): void {
  smooth = lenis;
}

/** Never made inert: they draw nothing and take no input. */
const UNDRAWN = new Set(["SCRIPT", "STYLE", "LINK", "META", "TEMPLATE", "NOSCRIPT"]);

/**
 * Holds the page still and puts everything but `keep` out of reach. Returns
 * the release, which is safe to call more than once.
 *
 * Out of reach: every sibling of `keep` and of each of its ancestors up to
 * <body>, so the whole page but `keep` and the elements that hold it. Those
 * that were already inert are left as they were, and stay inert after.
 */
export function holdPage(keep: Element): () => void {
  const root = document.documentElement;
  const before = { overflow: root.style.overflow, gutter: root.style.scrollbarGutter };
  // A scroll bar that takes room of its own (a desktop's) keeps it, so the
  // page does not shift sideways; one drawn over the page (a phone's) has no
  // room to keep, and keeping some anyway would leave a strip uncovered.
  // (Measured first: hiding the overflow takes the bar away.)
  const roomyBar = window.innerWidth > root.clientWidth;
  // hidden, not clip: the page can still be scrolled by the browser, so a
  // link to a part of it (#intro) still finds it as the sheet closes
  root.style.overflow = "hidden";
  if (roomyBar) root.style.scrollbarGutter = "stable";
  // the scroller there is now is the one stopped, and the one started again,
  // whichever SmoothScroll has registered by the time the hold ends
  const scroller = smooth;
  scroller?.stop();

  const made: Element[] = [];
  for (let el: Element | null = keep; el && el !== document.body; el = el.parentElement) {
    for (const sibling of Array.from(el.parentElement?.children ?? [])) {
      if (sibling === el || UNDRAWN.has(sibling.tagName) || sibling.hasAttribute("inert")) continue;
      sibling.setAttribute("inert", "");
      made.push(sibling);
    }
  }

  let held = true;
  return () => {
    if (!held) return;
    held = false;
    for (const el of made) el.removeAttribute("inert");
    root.style.overflow = before.overflow;
    root.style.scrollbarGutter = before.gutter;
    scroller?.start();
  };
}
