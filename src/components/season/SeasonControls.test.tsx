/**
 * The season picker: one radio per season, the one in season checked, each
 * named by its slot; choosing one changes the season. And the switch it
 * shares with the bookmark.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { SEASONS, type Season } from "@/lib/season/season";

const state = vi.hoisted(() => ({ season: "autumn" as Season, setSeason: vi.fn() }));
vi.mock("@/lib/season/store", () => ({
  useSeason: () => state.season,
  setSeason: (...args: unknown[]) => state.setSeason(...args),
}));

import { SeasonControls, Switch } from "./SeasonControls";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const radios = () => [...host.querySelectorAll<HTMLInputElement>('input[type="radio"]')];

beforeEach(() => {
  state.season = "autumn";
  state.setSeason = vi.fn();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("SeasonControls", () => {
  it("offers every season in order, each named by its slot, in a labelled group", () => {
    act(() => root.render(<SeasonControls id="nav" words={DEFAULT_COPY} />));
    expect(host.querySelector("[data-season-controls]")!.getAttribute("data-season-controls")).toBe("nav");
    expect(host.querySelector("fieldset")!.getAttribute("aria-label")).toBe(DEFAULT_COPY["nav.season.label"]);
    expect(radios().map((r) => r.value)).toEqual([...SEASONS]);
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(SEASONS.map((s) => DEFAULT_COPY[`nav.season.${s}`]));
    expect([...host.querySelectorAll("label")].map((l) => l.title)).toEqual(SEASONS.map((s) => DEFAULT_COPY[`nav.season.${s}`]));
    for (const radio of radios()) expect(radio.name).toBe("season-nav");
  });

  it("checks the season being shown, and only it", () => {
    state.season = "spring";
    act(() => root.render(<SeasonControls id="nav" words={DEFAULT_COPY} />));
    expect(radios().filter((r) => r.checked).map((r) => r.value)).toEqual(["spring"]);
  });

  it("uses the Notion words it is handed", () => {
    act(() => root.render(<SeasonControls id="nav" words={{ ...DEFAULT_COPY, "nav.season.winter": "Snow" }} />));
    expect(radios()[1].getAttribute("aria-label")).toBe("Snow");
  });

  it("changes the season from the picker when one is chosen", () => {
    act(() => root.render(<SeasonControls id="nav" words={DEFAULT_COPY} />));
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
