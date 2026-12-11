/**
 * The page's own scroll as an animation's clock: a CSS scroll-driven
 * animation, which the browser plays in step with the scroll itself, on its
 * compositor, never a frame behind it. On a phone, whose scrolling runs apart
 * from the page's script, anything moved by script as the page scrolls trails
 * the scroll, and shakes. TypeScript's DOM types do not have these yet.
 */

type ScrollTimelineOptions = { source?: Element | null; axis?: "block" | "inline" | "x" | "y" };
type ScrollTimelineConstructor = new (options?: ScrollTimelineOptions) => AnimationTimeline;

/** Keyframe timing for a scroll-driven animation: where in the scroll it starts and ends, as CSS lengths ("0px"). */
export type ScrollRange = { rangeStart: string; rangeEnd: string };

/**
 * The page's scroll as a timeline, or null where the browser has none (or
 * jsdom), or will not play an animation over part of one: then whoever
 * asked moves things by script, as before.
 */
export function pageScrollTimeline(): AnimationTimeline | null {
  const Timeline = (globalThis as { ScrollTimeline?: ScrollTimelineConstructor }).ScrollTimeline;
  if (typeof Timeline !== "function" || typeof Element.prototype.animate !== "function") return null;
  try {
    const timeline = new Timeline({ source: document.documentElement, axis: "block" });
    // a range over part of the scroll ("0px" to "100px") must be understood,
    // or an animation meant for the first screen would be spread over the page
    const probe = document.createElement("i");
    const run = probe.animate([{ opacity: 0 }, { opacity: 1 }], { timeline, rangeStart: "0px", rangeEnd: "100px" } as KeyframeAnimationOptions & ScrollRange);
    const end = (run as Animation & { rangeEnd?: { offset?: unknown } | string }).rangeEnd;
    const understood = String((typeof end === "object" ? end?.offset : end) ?? "").replace(/\s/g, "") === "100px";
    run.cancel();
    return understood ? timeline : null;
  } catch {
    return null;
  }
}
