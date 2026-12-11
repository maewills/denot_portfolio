/**
 * The bookmark's moves (SeasonPrompt.tsx), as Web Animations: the leaf that
 * flies to the season picker, the sheet unrolling behind its paper roll, and
 * rolling back up into the top of the page. Each returns its Animations and
 * knows nothing of React; whoever calls them checks for reduced motion.
 */

/** Rolling the sheet back up into the top of the page. */
export const ROLL_UP_MS = 900;
const ROLL_UP_EASE = "cubic-bezier(.55,.05,.35,1)";
const UNROLL_MS = 1100;
const UNROLL_EASE = "cubic-bezier(.33,.7,.25,1)";
/** How long the leaf takes to fly to the picker. */
export const FLIGHT_MS = 1000;

/** The sheet's clip, open (all of it shows) and shut (none of it). */
const OPEN = "inset(0 -40px -40px -40px)";
const SHUT = "inset(0 -40px 100% -40px)";

/** Whether this browser can animate the element at all (jsdom cannot). */
export function canAnimate(element: Element): boolean {
  return typeof element.animate === "function";
}

/**
 * The leaf, from low on the left of the window, spinning in to the picker's
 * middle (`to`): three quarters of a turn, so that it turns at the pace it
 * did on its old, slower flight (a turn and a half in 1.9 s).
 */
export function flyLeaf(leaf: HTMLElement, to: DOMRect): Animation {
  const endX = to.left + to.width / 2 - 23;
  const endY = to.top + to.height / 2 - 23;
  const startX = window.innerWidth * 0.22;
  const startY = window.innerHeight * 0.78;
  return leaf.animate(
    [
      { transform: `translate(${startX}px,${startY}px) rotate(0deg) scale(1.3)`, opacity: 0 },
      { transform: `translate(${startX + (endX - startX) * 0.35}px,${startY - 60}px) rotate(70deg) scale(1.3)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${startX + (endX - startX) * 0.7}px,${endY + 190}px) rotate(155deg) scale(1.1)`, opacity: 1, offset: 0.65 },
      { transform: `translate(${endX}px,${endY}px) rotate(270deg) scale(.5)`, opacity: 0 },
    ],
    { duration: FLIGHT_MS, easing: "cubic-bezier(.45,.05,.3,1)" },
  );
}

/**
 * Unrolls the sheet behind its paper roll, then settles it with a small
 * swing: [sheet, roll, swing]. `rollUp` turns the first two round if they
 * are still running.
 */
export function unroll(card: HTMLElement, body: HTMLElement, roll: HTMLElement): Animation[] {
  const height = card.offsetHeight;
  return [
    body.animate([{ clipPath: SHUT }, { clipPath: OPEN }], { duration: UNROLL_MS, easing: UNROLL_EASE }),
    roll.animate(
      [
        { transform: "translateY(0) scaleY(1.5)", opacity: 1 },
        { opacity: 1, offset: 0.85 },
        { transform: `translateY(${height}px) scaleY(.2)`, opacity: 0 },
      ],
      { duration: UNROLL_MS, easing: UNROLL_EASE },
    ),
    card.animate(
      [{ transform: "rotate(0)" }, { transform: "rotate(2.2deg)" }, { transform: "rotate(-1.4deg)" }, { transform: "rotate(.6deg)" }, { transform: "rotate(0)" }],
      { duration: 1600, delay: UNROLL_MS - 50, easing: "ease-in-out" },
    ),
  ];
}

/**
 * Rolls the sheet back up into the top of the page and calls `gone` once it
 * is up. Still unrolling (`unrolling`, from `unroll`), it turns round and
 * rolls back up from where it has got to, a little faster.
 */
export function rollUp(card: HTMLElement, body: HTMLElement, roll: HTMLElement, unrolling: readonly Animation[], gone: () => void): void {
  const [sheet, sheetRoll] = unrolling;
  if (sheet?.playState === "running" && sheetRoll) {
    for (const run of [sheet, sheetRoll]) {
      run.effect?.updateTiming({ fill: "both" }); // hold rolled up at the end
      run.playbackRate = 1.4;
      run.reverse();
    }
    sheet.onfinish = gone;
    return;
  }
  const height = card.offsetHeight;
  const timing = { duration: ROLL_UP_MS, easing: ROLL_UP_EASE, fill: "forwards" as const };
  body.animate([{ clipPath: OPEN }, { clipPath: SHUT, offset: 0.9 }, { clipPath: SHUT }], timing);
  roll
    .animate(
      [
        { transform: `translateY(${height}px) scaleY(.2)`, opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { transform: "translateY(0) scaleY(1.5)", opacity: 1, offset: 0.9 },
        { transform: "translateY(0) scaleY(.6)", opacity: 0 },
      ],
      timing,
    )
    .finished.then(gone, gone);
}
