/**
 * Runs `reached` once, the first time `share` of `el` is on screen, and
 * returns how to stop waiting. Where there is no IntersectionObserver it
 * never runs.
 *
 * An observer can hand over several entries at once: the first, taken as it
 * began to watch ("not on screen"), and another from a scroll that came
 * before the first was delivered ("on screen"), as when a page is opened part
 * way down or scrolled as it loads. Reading only the first of them misses
 * the arrival for good, since nothing changes afterwards to report again. So
 * any entry that is on screen counts.
 */
export function onceInView(el: Element, share: number, reached: () => void): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  const watch = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      reached();
    },
    { threshold: share },
  );
  watch.observe(el);
  return () => watch.disconnect();
}
