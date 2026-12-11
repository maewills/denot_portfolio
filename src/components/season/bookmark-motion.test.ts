import { describe, expect, it, vi } from "vitest";
import { FLIGHT_MS, ROLL_UP_MS, canAnimate, flyLeaf, rollUp, unroll } from "./bookmark-motion";

/** A stand-in Animation that remembers how it was made and what was done to it. */
function fakeAnimation(keyframes: Keyframe[], options: KeyframeAnimationOptions, playState: AnimationPlayState = "finished") {
  let done!: () => void;
  const finished = new Promise<void>((resolve) => (done = resolve));
  return {
    keyframes,
    options,
    playState,
    playbackRate: 1,
    onfinish: null as (() => void) | null,
    reverse: vi.fn(),
    cancel: vi.fn(),
    effect: { updateTiming: vi.fn() },
    finished,
    finish: () => done(),
  };
}
type Fake = ReturnType<typeof fakeAnimation>;

/** An element whose animate() hands back fakes, kept in `runs`. */
function animated(height = 200, playState?: AnimationPlayState) {
  const element = document.createElement("div");
  const runs: Fake[] = [];
  Object.defineProperty(element, "offsetHeight", { value: height });
  element.animate = ((keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    const run = fakeAnimation(keyframes, options, playState);
    runs.push(run);
    return run;
  }) as unknown as HTMLElement["animate"];
  return { element, runs };
}

describe("canAnimate", () => {
  it("is false where the browser has no Web Animations (jsdom)", () => {
    expect(canAnimate(document.createElement("div"))).toBe(false);
    expect(canAnimate(animated().element)).toBe(true);
  });
});

describe("flyLeaf", () => {
  it("flies from low on the left of the window, fading in, to the middle of the picker, fading out", () => {
    const leaf = animated();
    const rect = { left: 500, top: 20, width: 100, height: 40 } as DOMRect;
    flyLeaf(leaf.element, rect);
    const [run] = leaf.runs;
    expect(run.options.duration).toBe(FLIGHT_MS);
    const first = run.keyframes[0];
    const last = run.keyframes[run.keyframes.length - 1];
    expect(first.transform).toBe(`translate(${window.innerWidth * 0.22}px,${window.innerHeight * 0.78}px) rotate(0deg) scale(1.3)`);
    expect(first.opacity).toBe(0);
    // The leaf is 46px across: its middle lands on the picker's.
    expect(last.transform).toBe("translate(527px,17px) rotate(270deg) scale(.5)");
    expect(last.opacity).toBe(0);
  });

  it("is quick, and spins no faster than its old, slower flight did (a turn and a half in 1.9 s)", () => {
    const leaf = animated();
    flyLeaf(leaf.element, { left: 500, top: 20, width: 100, height: 40 } as DOMRect);
    const [run] = leaf.runs;
    expect(FLIGHT_MS).toBe(1000);
    const turns = run.keyframes.map((frame) => Number(/rotate\((-?[\d.]+)deg\)/.exec(String(frame.transform))![1]));
    // always the same way round
    for (let i = 1; i < turns.length; i++) expect(turns[i]).toBeGreaterThan(turns[i - 1]);
    expect(turns.at(-1)! / FLIGHT_MS).toBeLessThanOrEqual(520 / 1900);
  });
});

describe("unroll", () => {
  it("opens the sheet's clip while its roll runs down the sheet's height, then swings the card once both are nearly done", () => {
    const card = animated(240);
    const body = animated();
    const roll = animated();
    const runs = unroll(card.element, body.element, roll.element);
    expect(runs).toEqual([body.runs[0], roll.runs[0], card.runs[0]]);
    expect(body.runs[0].keyframes.map((frame) => frame.clipPath)).toEqual(["inset(0 -40px 100% -40px)", "inset(0 -40px -40px -40px)"]);
    expect(roll.runs[0].keyframes.at(-1)?.transform).toBe("translateY(240px) scaleY(.2)");
    expect(card.runs[0].options.delay).toBeLessThan(Number(body.runs[0].options.duration));
  });
});

describe("rollUp", () => {
  it("rolls a settled sheet back up from the foot, holding there, and says when it is gone", async () => {
    const card = animated(180);
    const body = animated();
    const roll = animated();
    const gone = vi.fn();
    rollUp(card.element, body.element, roll.element, [], gone);
    expect(body.runs[0].options).toMatchObject({ duration: ROLL_UP_MS, fill: "forwards" });
    expect(body.runs[0].keyframes.at(-1)?.clipPath).toBe("inset(0 -40px 100% -40px)");
    expect(roll.runs[0].keyframes[0].transform).toBe("translateY(180px) scaleY(.2)");
    expect(gone).not.toHaveBeenCalled();
    roll.runs[0].finish();
    await roll.runs[0].finished;
    expect(gone).toHaveBeenCalledTimes(1);
  });

  it("turns a sheet still unrolling round, faster, from where it has got to, and starts nothing new", () => {
    const card = animated();
    const body = animated();
    const roll = animated();
    const sheet = fakeAnimation([], {}, "running");
    const sheetRoll = fakeAnimation([], {}, "running");
    const swing = fakeAnimation([], {}, "idle");
    const gone = vi.fn();
    rollUp(card.element, body.element, roll.element, [sheet, sheetRoll, swing] as unknown as Animation[], gone);
    for (const run of [sheet, sheetRoll]) {
      expect(run.reverse).toHaveBeenCalledTimes(1);
      expect(run.playbackRate).toBe(1.4);
      expect(run.effect.updateTiming).toHaveBeenCalledWith({ fill: "both" });
    }
    expect(swing.reverse).not.toHaveBeenCalled();
    expect(body.runs).toHaveLength(0);
    expect(roll.runs).toHaveLength(0);
    sheet.onfinish?.();
    expect(gone).toHaveBeenCalledTimes(1);
  });
});
