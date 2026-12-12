/**
 * Entrances (entrance.ts, globals.css "Entrances", docs/entrances.md): what
 * script brings in is unseen from the very first paint, so nothing on a page
 * shows, goes and comes back. CSS hides and script brings in; these hold the
 * two to the same conditions, and hold the fallbacks for when script is late,
 * off, or motion is unwelcome. Each rule is found in the parsed stylesheet by
 * what it selects (src/test/css.ts, styleOf), however it is grouped or
 * written. How a piece looks before script is the components' own tests
 * (Hero.test.tsx, Reveal.test.tsx).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MoonMinimal } from "@/components/home/MoonMinimal";
import { DUSK_MS } from "@/lib/season/store";
import { css, keyframes, media, property, styleOf, stylesheet } from "@/test/css";
import { sourceFiles } from "@/test/files";
import { ENTER_ANYWAY_FADE_MS, ENTER_ANYWAY_MS, ENTER_PROPERTY, ENTRANCE, NO_SCRIPT_CSS, entrancePlays, type EntranceKind } from "./entrance";

const root = process.cwd();
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const globals = stylesheet("src/app/globals.css");
/** The clock: what each entrance runs, for its pieces to show anyway. */
const CLOCK = `enter-anyway ${ENTER_ANYWAY_FADE_MS / 1000}s ease-out ${ENTER_ANYWAY_MS / 1000}s forwards`;
const seasons = stylesheet("src/app/seasons.css");

/** Every component and page, as text (tests left out). */
const components = sourceFiles("src", /\.tsx$/).map((file) => ({ file, text: read(file) }));

describe("the stylesheet hides exactly what script brings in", () => {
  it("draws every entrance's pieces at --enter, 1 unless an entrance is waiting", () => {
    expect(property(globals, "--enter")).toEqual({ syntax: '"<number>"', inherits: "true", "initial-value": "1" });
    expect(ENTER_PROPERTY).toBe("--enter");
  });

  it("hides the hero's opening and the nav under the same condition as script plays them", () => {
    const block = media(globals, ENTRANCE.motion);
    expect(styleOf(block, "[data-entrance]")).toEqual({ "--enter": "0", animation: CLOCK });
    expect(styleOf(block, '[data-entrance="motion"] [data-enter]:not([data-enter="flight"])')).toEqual({ opacity: "var(--enter)" });
    expect(styleOf(block, '[data-entrance="motion"][data-enter]')).toEqual({ opacity: "var(--enter)" });
    // the home page's nav logo waits only until the title's flight has begun
    expect(styleOf(block, ':root:not([data-title]) [data-entrance="motion"] [data-enter="flight"]')).toEqual({ opacity: "var(--enter)" });
  });

  it("hides what rises into view under the same condition as script raises it", () => {
    const block = media(globals, ENTRANCE.desktop);
    expect(styleOf(block, '[data-entrance="desktop"] [data-enter]')).toEqual({ opacity: "var(--enter)" });
  });

  it("shows anything script has not taken over once the clock runs out", () => {
    expect(keyframes(globals, "enter-anyway")).toEqual([{ at: "to", declarations: { "--enter": "1" } }]);
  });

  it("lifts the hero's night and sets its moon with the clock, should script never come", () => {
    const block = media(globals, ENTRANCE.motion);
    // the night's foot fading out with it, so no line shows where the hero ends (Hero.tsx, NIGHT_FOOT)
    expect(styleOf(block, '[data-entrance="motion"] .hero-overlay')).toEqual({ opacity: "calc(1 - var(--enter))", "--night-foot": "calc(var(--enter) * 40%)" });
    expect(styleOf(block, '[data-entrance="motion"] .hero-moon')).toEqual({
      animation: CLOCK.replace("enter-anyway", "hero-moon-set"),
    });
    expect(keyframes(globals, "hero-moon-set")).toEqual([{ at: "to", declarations: { opacity: "0", visibility: "hidden" } }]);
  });

  it("keeps the lightbulb's clock running through its nudge", () => {
    // the nudge's own animation would otherwise take the clock's place, and
    // start it again from nothing when the nudge ended
    const nudge = styleOf(seasons, ".festive-button[data-nudging]");
    expect(nudge.animation.split(",").map((part) => part.trim())[0]).toBe(CLOCK);
  });
});

/**
 * These read the components' source as text, and narrowly: which entrance
 * each one opens, and that the effect bringing its pieces in asks
 * entrancePlays. Effects do not run when a component is drawn to markup, and
 * the list must cover every component, new ones too, which no set of
 * renders written here could promise.
 */
describe("the markup", () => {
  const entrances = components.flatMap(({ file, text }) => [...text.matchAll(/data-entrance="([^"]*)"/g)].map((m) => ({ file, kind: m[1] })));

  it("writes each entrance's kind out, so none is missed here", () => {
    // a kind given as an expression (data-entrance={kind}) would slip past the list above
    for (const { file, text } of components) expect(text, file).not.toMatch(/data-entrance=\{/);
  });

  it("names only kinds of entrance the stylesheet and script know", () => {
    expect(entrances.length).toBeGreaterThan(0);
    for (const { file, kind } of entrances) expect(Object.keys(ENTRANCE), file).toContain(kind);
  });

  it("covers the hero, the nav, the lightbulb, Reveal and the home page's sections", () => {
    const files = entrances.map(({ file }) => path.basename(file));
    expect(files).toEqual(
      expect.arrayContaining(["Hero.tsx", "Nav.tsx", "FestiveButton.tsx", "Reveal.tsx", "Intro.tsx", "HowWeWork.tsx", "UnderLeafSection.tsx"]),
    );
  });

  it("brings each piece in to where it belongs, never 'from' what it is drawn at", () => {
    // gsap.from() animates to the value it reads, and a waiting piece reads 0
    for (const { file, text } of components.filter(({ text }) => /data-entrance=/.test(text))) {
      expect(text, file).not.toMatch(/gsap\.from\(/);
    }
  });

  it("asks entrancePlays, for its own kind, wherever script brings pieces in", () => {
    // the home page's sections rise by one hook, which asks for them
    const SECTION_HOOK = "src/lib/motion/use-scroll-entrance.ts";
    for (const { file, kind } of entrances) {
      // the lightbulb's entrance is played by the nav, which renders it
      const named = path.basename(file) === "FestiveButton.tsx" ? "src/components/chrome/Nav.tsx" : file;
      const owner = kind === "desktop" && read(named).includes("useScrollEntrance(") ? SECTION_HOOK : named;
      expect(read(owner), file).toContain(`entrancePlays("${kind}"`);
    }
    expect(read(SECTION_HOOK)).not.toMatch(/gsap\.from\(/);
  });
});

describe("with scripting off", () => {
  // that every page carries it, in a <noscript> in its <head>: e2e/entrances.spec.ts
  const noScript = css(NO_SCRIPT_CSS);

  it("shows every entrance's pieces at once", () => {
    expect(styleOf(noScript, "[data-entrance]")).toEqual({ "--enter": "1 !important" });
  });

  it("finishes the home page's opening as script would: the night holds from the first frame, then lifts; the moon sets", () => {
    // `both`: --enter is 1 at once, so without its first keyframe held through
    // the delay the night would be lifted from the start, then fall and lift
    // and its foot feathers as it lifts, from whole (Hero.tsx, NIGHT_FOOT)
    expect(styleOf(noScript, ".hero-overlay")).toEqual({
      animation: "heroOverlayFade 3s ease-in-out 1.8s both,heroNightFoot 1.2s ease-out 1.8s both !important",
    });
    expect(keyframes(globals, "heroNightFoot")).toEqual([
      { at: "from", declarations: { "--night-foot": "0%" } },
      { at: "to", declarations: { "--night-foot": "40%" } },
    ]);
    expect(styleOf(noScript, ".hero-moon").animation).toMatch(/^hero-moon-set .* forwards !important$/);
    expect(keyframes(globals, "heroOverlayFade")).toEqual([
      { at: "0%", declarations: { opacity: "1" } },
      { at: "100%", declarations: { opacity: "0" } },
    ]);
    expect(keyframes(globals, "hero-moon-set")).not.toEqual([]);
  });
});

describe("with reduced motion", () => {
  it("draws no night over the hero at all, so it never waits to lift", () => {
    const block = media(globals, "(prefers-reduced-motion: reduce)");
    expect(styleOf(block, ".hero-overlay")).toEqual({ display: "none" });
    expect(styleOf(block, ".hero-moon")).toEqual({ display: "none" });
    // and the moon drawn is the one that rule names
    document.body.innerHTML = renderToStaticMarkup(createElement(MoonMinimal, { alt: "" }));
    expect(document.querySelector(".hero-moon")).not.toBeNull();
    document.body.innerHTML = "";
  });
});

describe("the home page starting again", () => {
  it("falls to exactly the night the page opens on: the hero's overlay, stop for stop", () => {
    /** A gradient's stops: each colour's alpha and where it stands. */
    const stops = (gradient: string) => [...gradient.matchAll(/\/ ([\d.]+)\) (\d+%)/g)].map((m) => `${m[1]} ${m[2]}`);
    const night = styleOf(globals, ".hero-overlay").background;
    const restart = styleOf(seasons, ".season-night[data-restart]").background;
    for (const gradient of [night, restart]) expect(gradient).toMatch(/^radial-gradient\(\s*ellipse at center,/);
    expect(stops(restart)).toEqual(stops(night));
    expect(stops(restart)).toEqual(["0.85 0%", "0.92 100%"]);
  });

  it("puts the page's own pieces away as the dusk falls, over the dusk's own time", () => {
    expect(DUSK_MS).toBeGreaterThan(0);
    // so what is left under the night is the landscape the new page opens on
    const away = styleOf(seasons, ':root[data-night="restart"] :is([data-enter], .hero-late, .flyleaf-late, .cookie-pocket)');
    expect(away).toEqual({ opacity: "0 !important", transition: `opacity ${DUSK_MS / 1000}s ease-in !important` });
  });
});

describe("entrancePlays", () => {
  // jsdom has no matchMedia: each test puts in the one it asks
  const media = (matching: string[]) =>
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: matching.includes(query), media: query }) as MediaQueryList);
  const entrance = (enter: string | null) => {
    const el = document.body.appendChild(document.createElement("div"));
    if (enter !== null) el.style.setProperty(ENTER_PROPERTY, enter);
    return el;
  };

  afterEach(() => {
    document.body.innerHTML = "";
    vi.unstubAllGlobals();
  });

  it.each(Object.keys(ENTRANCE) as EntranceKind[])("plays a %s entrance whose pieces are waiting", (kind) => {
    media([ENTRANCE[kind]]);
    expect(entrancePlays(kind, entrance("0"))).toBe(true);
  });

  it("leaves be an entrance whose condition does not hold: its pieces were never hidden", () => {
    media([ENTRANCE.motion]);
    expect(entrancePlays("desktop", entrance("0"))).toBe(false);
    media([]);
    expect(entrancePlays("motion", entrance("0"))).toBe(false);
  });

  it("leaves be an entrance CSS has stopped waiting for: its pieces are on show", () => {
    media([ENTRANCE.motion]);
    expect(entrancePlays("motion", entrance("1"))).toBe(false);
    expect(entrancePlays("motion", entrance(null))).toBe(false);
  });

  it("plays nothing with no entrance, or no way to ask", () => {
    media([ENTRANCE.motion]);
    expect(entrancePlays("motion", null)).toBe(false);
    vi.stubGlobal("matchMedia", () => {
      throw new Error("no matchMedia");
    });
    expect(entrancePlays("motion", entrance("0"))).toBe(false);
  });
});
