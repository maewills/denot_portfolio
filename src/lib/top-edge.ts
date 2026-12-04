/**
 * The top edge of the page, on a desktop: pulling down past it does nothing.
 *
 * macOS 27 (2026) brought the phone's pull to refresh to the Mac: two
 * fingers drawn down a trackpad at the top of a page reload it, in Safari,
 * and Chrome on a MacBook has been seen doing it too. On the home page the
 * top is just where the opening leaves a visitor, and where the season
 * bookmark drops in (SeasonPrompt.tsx): reaching up for it reloaded the page
 * under it, and the bookmark was gone for good.
 *
 * Lenis (SmoothScroll.tsx) cancels most of a wheel gesture, but lets through
 * a wheel event with no movement up or down, and Chrome lets a page cancel
 * the rest of a gesture only if it cancelled the gesture's first wheel
 * event. So the top edge is held twice, on a desktop only (phones keep
 * their pull to refresh, and have no Lenis):
 *
 * - globals.css: `overscroll-behavior-y: none` on the page, which tells the
 *   browser the page has no use for its pull at the edge.
 * - holdTopEdge(), here: a wheel turned upwards (or not yet either way) at
 *   the very top of the page, where there is nothing above to scroll to, is
 *   cancelled, unless it is over a panel of its own that can still scroll up
 *   (a case study, the Ko-fi pop-up). Sideways (two-finger Back and Forward)
 *   and pinch zoom (a wheel with ctrl) are left to the browser.
 */

/** Something under the wheel can still scroll up: a panel of its own, scrolled down. */
function roomAbove(event: Event): boolean {
  for (const node of event.composedPath()) {
    if (node === document.documentElement || node === document.body || node === document) break;
    if (!(node instanceof Element) || node.scrollTop <= 0) continue;
    if (/auto|scroll|overlay/.test(getComputedStyle(node).overflowY)) return true;
  }
  return false;
}

/** Whether a wheel event is one to cancel: a pull down past the top of the page. */
export function pullsPastTop(event: WheelEvent): boolean {
  if (!event.cancelable || event.ctrlKey) return false;
  // Down the page, or sideways (Back and Forward), is not a pull.
  if (event.deltaY > 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return false;
  if (window.scrollY > 0) return false;
  return !roomAbove(event);
}

/** Holds the top edge of the page while it is on: returns the letting go. */
export function holdTopEdge(): () => void {
  const onWheel = (event: WheelEvent) => {
    if (pullsPastTop(event)) event.preventDefault();
  };
  // Not passive: a wheel listener on the window is passive unless it says so.
  window.addEventListener("wheel", onWheel, { passive: false });
  return () => window.removeEventListener("wheel", onWheel);
}
