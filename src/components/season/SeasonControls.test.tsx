/**
 * The season picker. On a desktop: one radio per season, the one in season
 * checked, each named by its slot and saying its name under it, a dot under
 * the season shown; choosing one changes the season. On a phone: one glyph,
 * each tap turning it on to the next season, chosen as soon as it has
 * turned (TURN_HOLD_MS) unless another tap comes first, with nothing drawn
 * to wait out. Both play the invite's steps. And the switch
 * it shares with the bookmark.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { TURN_HOLD_MS } from "@/lib/season/picker";
import { SEASONS, type Season } from "@/lib/season/season";

const state = vi.hoisted(() => ({
  season: "autumn" as Season,
  setSeason: vi.fn(),
  step: null as number | null,
  bookmarkHere: [] as boolean[],
}));
vi.mock("@/lib/season/store", () => ({
  useSeason: () => state.season,
  setSeason: (...args: unknown[]) => state.setSeason(...args),
}));
vi.mock("./use-season-invite", () => ({
  useSeasonInvite: (_ref: unknown, bookmarkHere: boolean) => {
    state.bookmarkHere.push(bookmarkHere);
    return state.step;
  },
}));

import { SeasonControls, Switch } from "./SeasonControls";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const radios = () => [...host.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
const turnButton = () => host.querySelector<HTMLButtonElement>(".season-turn")!;
/** The season the phone's one glyph shows. */
const glyphShown = () => {
  const on = [...host.querySelectorAll(".season-turn-glyphs > span")].map((span, n) => (span.hasAttribute("data-on") ? SEASONS[n] : null));
  expect(on.filter(Boolean)).toHaveLength(1);
  return on.find(Boolean);
};
const dotsOn = () => [...host.querySelectorAll(".season-dots i")].map((dot) => dot.hasAttribute("data-on"));
/** Anything drawn round the glyph while its season waits to be chosen: nothing ever is. */
const ring = () => [...host.querySelectorAll(".season-turn svg")].find((svg) => !svg.closest(".season-turn-glyphs")) ?? null;
const said = () => host.querySelector('[aria-live="polite"]')!.textContent;
const draw = (words = DEFAULT_COPY, bookmark?: boolean) => act(() => root.render(<SeasonControls id="nav" words={words} bookmark={bookmark} />));
const tap = () => act(() => turnButton().click());
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  Object.assign(state, { season: "autumn", setSeason: vi.fn(), step: null, bookmarkHere: [] });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("SeasonControls on a desktop", () => {
  it("offers every season in order, each named by its slot, in a labelled group", () => {
    draw();
    expect(host.querySelector("[data-season-controls]")!.getAttribute("data-season-controls")).toBe("nav");
    expect(host.querySelector("fieldset")!.getAttribute("aria-label")).toBe(DEFAULT_COPY["nav.season.label"]);
    expect(radios().map((r) => r.value)).toEqual([...SEASONS]);
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(SEASONS.map((s) => DEFAULT_COPY[`nav.season.${s}`]));
    for (const radio of radios()) expect(radio.name).toBe("season-nav");
  });

  it("says each season's name under it, drawn for the eye only: the radio's own name is what is read", () => {
    draw();
    const tips = [...host.querySelectorAll(".season-tip")];
    expect(tips.map((tip) => tip.textContent)).toEqual(SEASONS.map((s) => DEFAULT_COPY[`nav.season.${s}`]));
    for (const tip of tips) expect(tip.getAttribute("aria-hidden")).toBe("true");
    // no browser tooltip as well, late and in another style
    for (const label of host.querySelectorAll("label")) expect(label.hasAttribute("title")).toBe(false);
  });

  it("checks the season being shown, and only it, with the dot under it", () => {
    state.season = "spring";
    draw();
    expect(radios().filter((r) => r.checked).map((r) => r.value)).toEqual(["spring"]);
    expect(host.querySelector<HTMLElement>(".season-glyphs")!.style.getPropertyValue("--at")).toBe("2");
    expect(host.querySelector(".season-dot")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("uses the Notion words it is handed", () => {
    draw({ ...DEFAULT_COPY, "nav.season.winter": "Snow", "nav.season.turn": "{season}, then {next}" });
    expect(radios()[1].getAttribute("aria-label")).toBe("Snow");
    expect(host.querySelectorAll(".season-tip")[1].textContent).toBe("Snow");
    expect(turnButton().getAttribute("aria-label")).toBe("Autumn, then Snow");
  });

  it("changes the season from the picker when one is chosen", () => {
    draw();
    act(() => radios()[3].click());
    expect(state.setSeason).toHaveBeenCalledWith("summer", "picker");
  });

  it("keeps two pickers on a page in separate groups", () => {
    act(() =>
      root.render(
        <>
          <SeasonControls id="nav" words={DEFAULT_COPY} />
          <SeasonControls id="menu" words={DEFAULT_COPY} />
        </>,
      ),
    );
    expect(new Set(radios().map((r) => r.name))).toEqual(new Set(["season-nav", "season-menu"]));
  });
});

describe("SeasonControls on a phone", () => {
  beforeEach(() => vi.useFakeTimers());

  it("is one button, named for the season it shows and the one a tap brings", () => {
    state.season = "summer";
    draw();
    expect(turnButton().type).toBe("button");
    expect(turnButton().getAttribute("aria-label")).toBe("Season: Summer. Tap for Autumn");
    expect(glyphShown()).toBe("summer");
    expect(dotsOn()).toEqual([false, false, false, true]);
    // nothing turns as the page loads
    expect(turnButton().hasAttribute("data-turning")).toBe(false);
    expect(ring()).toBeNull();
    expect(said()).toBe("");
  });

  it("turns on to the next season at a tap, says it, and chooses it as soon as it has turned", () => {
    draw();
    tap();
    expect(glyphShown()).toBe("winter");
    expect(dotsOn()).toEqual([false, true, false, false]);
    expect(turnButton().hasAttribute("data-turning")).toBe(true);
    expect(turnButton().getAttribute("aria-label")).toBe("Season: Winter. Tap for Spring");
    expect(said()).toBe("Winter");
    // nothing is drawn round it to wait out: its season comes within a moment
    expect(ring()).toBeNull();
    expect(TURN_HOLD_MS).toBeLessThanOrEqual(700);
    wait(TURN_HOLD_MS - 1);
    expect(state.setSeason).not.toHaveBeenCalled();
    wait(1);
    expect(state.setSeason).toHaveBeenCalledTimes(1);
    expect(state.setSeason).toHaveBeenCalledWith("winter", "picker");
  });

  it("passes a season on the way without choosing it: one change, to where the taps stop", () => {
    draw();
    tap();
    wait(TURN_HOLD_MS - 200);
    tap();
    // its wait starts again
    expect(glyphShown()).toBe("spring");
    expect(said()).toBe("Spring");
    wait(TURN_HOLD_MS - 1);
    expect(state.setSeason).not.toHaveBeenCalled();
    wait(1);
    expect(state.setSeason.mock.calls).toEqual([["spring", "picker"]]);
  });

  it("turned all the way round, back to the season shown, has nothing to choose", () => {
    draw();
    for (let n = 0; n < SEASONS.length; n++) tap();
    expect(glyphShown()).toBe("autumn");
    expect(ring()).toBeNull();
    expect(said()).toBe("");
    wait(TURN_HOLD_MS * 3);
    expect(state.setSeason).not.toHaveBeenCalled();
    // and goes round again from there
    tap();
    expect(glyphShown()).toBe("winter");
  });

  it("settles on a season changed meanwhile by anything else, and chooses nothing", () => {
    draw();
    tap();
    tap();
    state.season = "summer";
    draw();
    expect(glyphShown()).toBe("summer");
    expect(ring()).toBeNull();
    wait(TURN_HOLD_MS * 2);
    expect(state.setSeason).not.toHaveBeenCalled();
  });

  it("settles on the season it chose", () => {
    draw();
    tap();
    wait(TURN_HOLD_MS);
    state.season = "winter";
    draw();
    expect(glyphShown()).toBe("winter");
    expect(ring()).toBeNull();
    expect(turnButton().getAttribute("aria-label")).toBe("Season: Winter. Tap for Spring");
    expect(state.setSeason).toHaveBeenCalledTimes(1);
  });

  it("chooses nothing once it is gone", () => {
    draw();
    tap();
    act(() => root.unmount());
    root = createRoot(host);
    wait(TURN_HOLD_MS * 2);
    expect(state.setSeason).not.toHaveBeenCalled();
  });
});

describe("SeasonControls' invite", () => {
  it("tells the invite whether the bookmark can drop on this page", () => {
    draw(DEFAULT_COPY, true);
    draw(DEFAULT_COPY);
    expect(state.bookmarkHere).toEqual([true, false]);
  });

  it("on a desktop, lifts each glyph in turn, the dot running under it, and lets them settle", () => {
    state.season = "winter";
    draw();
    const lit = () => [...host.querySelectorAll(".season-glyphs label")].map((label) => label.hasAttribute("data-lit"));
    const at = () => host.querySelector<HTMLElement>(".season-glyphs")!.style.getPropertyValue("--at");
    const picker = host.querySelector(".season-picker")!;
    expect(picker.hasAttribute("data-inviting")).toBe(false);
    for (let step = 0; step < SEASONS.length; step++) {
      state.step = step;
      draw();
      expect(picker.hasAttribute("data-inviting")).toBe(true);
      expect(lit()).toEqual(SEASONS.map((_, n) => n === step));
      expect(at()).toBe(String(step));
    }
    state.step = null;
    draw();
    expect(picker.hasAttribute("data-inviting")).toBe(false);
    expect(lit()).toEqual([false, false, false, false]);
    expect(at()).toBe("1");
    // the season is never changed by it
    expect(radios().filter((r) => r.checked).map((r) => r.value)).toEqual(["winter"]);
    expect(state.setSeason).not.toHaveBeenCalled();
  });

  it("on a phone, turns the glyph through the next three seasons and home again, the dots with it, choosing none", () => {
    state.season = "spring";
    draw();
    const seen: { glyph: unknown; dots: boolean[] }[] = [];
    for (const step of [0, 1, 2, 3]) {
      state.step = step;
      draw();
      seen.push({ glyph: glyphShown(), dots: dotsOn() });
    }
    expect(seen.map((s) => s.glyph)).toEqual(["summer", "autumn", "winter", "spring"]);
    expect(seen[0].dots).toEqual([false, false, false, true]);
    expect(turnButton().hasAttribute("data-turning")).toBe(true);
    state.step = null;
    draw();
    expect(glyphShown()).toBe("spring");
    // no ring, nothing said, nothing chosen: it only shows what a tap does
    expect(ring()).toBeNull();
    expect(said()).toBe("");
    expect(turnButton().getAttribute("aria-label")).toBe("Season: Spring. Tap for Summer");
    expect(state.setSeason).not.toHaveBeenCalled();
  });
});

describe("Switch", () => {
  it("says whether it is on and asks for the other state when pressed", () => {
    const onChange = vi.fn();
    act(() => root.render(<Switch on={false} label="Festive" onChange={onChange} className="big" />));
    const button = host.querySelector("button")!;
    expect(button.getAttribute("role")).toBe("switch");
    expect(button.getAttribute("aria-checked")).toBe("false");
    expect(button.getAttribute("aria-label")).toBe("Festive");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.className).toBe("season-switch big");
    act(() => button.click());
    expect(onChange).toHaveBeenLastCalledWith(true);
    act(() => root.render(<Switch on label="Festive" onChange={onChange} />));
    expect(button.getAttribute("aria-checked")).toBe("true");
    act(() => button.click());
    expect(onChange).toHaveBeenLastCalledWith(false);
  });
});
