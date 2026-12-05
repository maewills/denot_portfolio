/**
 * Entrances (entrance.ts, globals.css "Entrances", docs/entrances.md): what
 * script brings in is unseen from the very first paint, so nothing on a page
 * shows, goes and comes back. CSS hides and script brings in; these hold the
 * two to the same conditions, and hold the fallbacks for when script is late,
 * off, or motion is unwelcome.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ENTER_ANYWAY_FADE_MS, ENTER_ANYWAY_MS, ENTER_PROPERTY, ENTRANCE, NO_SCRIPT_CSS, entrancePlays, type EntranceKind } from "./entrance";

const root = process.cwd();
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const globals = read("src/app/globals.css");
/** The clock: what each entrance runs, for its pieces to show anyway. */
const CLOCK = `enter-anyway ${ENTER_ANYWAY_FADE_MS / 1000}s ease-out ${ENTER_ANYWAY_MS / 1000}s forwards`;
const seasons = read("src/app/seasons.css");

/** Every component and page, as text (tests left out). */
const sources = (dir: string): string[] =>
  readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(file);
    return /\.tsx$/.test(entry.name) && !/\.test\.tsx$/.test(entry.name) ? [file] : [];
  });
const components = sources("src").map((file) => ({ file, text: read(file) }));

/** The bodies of every `@media <condition> { ... }` block, braces balanced. */
function mediaBlock(css: string, condition: string): string {
  const bodies: string[] = [];
  for (let start = css.indexOf(`@media ${condition} {`); start >= 0; start = css.indexOf(`@media ${condition} {`, start + 1)) {
    const open = css.indexOf("{", start);
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === "{") depth++;
      if (css[i] === "}" && --depth === 0) {
        bodies.push(css.slice(open + 1, i));
        break;
      }
    }
  }
  if (!bodies.length) throw new Error(`no @media ${condition}`);
  return bodies.join("\n");
}

/** Declarations of the rule whose selector list is exactly `selector` in `css`. */
function rule(css: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/,\s*/g, ",\\s*");
  const match = new RegExp(`(?:^|[}/\\n])\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css.replace(/\/\*[\s\S]*?\*\//g, "\n"));
  if (!match) throw new Error(`no rule for ${selector}`);
  return Object.fromEntries(
    match[1]
      .split(";")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim()]),
  );
}

describe("the stylesheet hides exactly what script brings in", () => {
  it("draws every entrance's pieces at --enter, 1 unless an entrance is waiting", () => {
    expect(globals).toMatch(/@property --enter \{\s*syntax: "<number>";\s*inherits: true;\s*initial-value: 1;\s*\}/);
    expect(ENTER_PROPERTY).toBe("--enter");
  });

  it("hides the hero's opening and the nav under the same condition as script plays them", () => {
    const block = mediaBlock(globals, ENTRANCE.motion);
    expect(rule(block, "[data-entrance]")).toEqual({ "--enter": "0", animation: CLOCK });
    expect(rule(block, '[data-entrance="motion"] [data-enter]:not([data-enter="flight"]), [data-entrance="motion"][data-enter]')).toEqual({ opacity: "var(--enter)" });
    // the home page's nav logo waits only until the title's flight has begun
    expect(rule(block, ':root:not([data-title]) [data-entrance="motion"] [data-enter="flight"]')).toEqual({ opacity: "var(--enter)" });
  });

  it("hides what rises into view under the same condition as script raises it", () => {
    const block = mediaBlock(globals, ENTRANCE.desktop);
    expect(rule(block, '[data-entrance="desktop"] :is([data-enter], [data-fn-reveal])')).toEqual({ opacity: "var(--enter)" });
  });

  it("shows anything script has not taken over once the clock runs out", () => {
    expect(globals).toMatch(/@keyframes enter-anyway \{\s*to \{ --enter: 1; \}\s*\}/);
  });

  it("lifts the hero's night and sets its moon with the clock, should script never come", () => {
    const block = mediaBlock(globals, ENTRANCE.motion);
    expect(rule(block, '[data-entrance="motion"] .hero-overlay')).toEqual({ opacity: "calc(1 - var(--enter))" });
    expect(rule(block, '[data-entrance="motion"] .hero-moon')).toEqual({
      animation: CLOCK.replace("enter-anyway", "hero-moon-set"),
    });
    expect(globals).toMatch(/@keyframes hero-moon-set \{\s*to \{ opacity: 0; visibility: hidden; \}\s*\}/);
  });

  it("leaves the line above the title to opacity alone: no inline clip that only script could undo", () => {
    const prehead = /<div\s+ref=\{preheadRef\}[^>]*>/.exec(read("src/components/home/Hero.tsx"))?.[0];
    expect(prehead).toContain('data-enter=""');
    expect(prehead).not.toMatch(/clip/i);
  });

  it("keeps the lightbulb's clock running through its nudge", () => {
    // the nudge's own animation would otherwise take the clock's place, and
    // start it again from nothing when the nudge ended
    const nudge = rule(seasons, ".festive-button[data-nudging]");
    expect(nudge.animation.split(",").map((part) => part.trim())[0]).toBe(CLOCK);
  });
});

describe("the markup", () => {
  const entrances = components.flatMap(({ file, text }) => [...text.matchAll(/data-entrance="([^"]*)"/g)].map((m) => ({ file, kind: m[1] })));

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
      const named = path.basename(file) === "FestiveButton.tsx" ? "src/components/Nav.tsx" : file;
      const owner = kind === "desktop" && read(named).includes("useScrollEntrance(") ? SECTION_HOOK : named;
      expect(read(owner), file).toContain(`entrancePlays("${kind}"`);
    }
    expect(read(SECTION_HOOK)).not.toMatch(/gsap\.from\(/);
  });
});

describe("with scripting off", () => {
  it("is in a <noscript> at the top of every page", () => {
    expect(read("src/app/layout.tsx")).toMatch(/<noscript>\s*<style dangerouslySetInnerHTML=\{\{ __html: NO_SCRIPT_CSS \}\} \/>\s*<\/noscript>/);
  });

  it("shows every entrance's pieces at once", () => {
    expect(NO_SCRIPT_CSS).toContain("[data-entrance]{--enter:1!important}");
  });

  it("finishes the home page's opening as script would: the night holds from the first frame, then lifts; the moon sets", () => {
    // `both`: --enter is 1 at once, so without its first keyframe held through
    // the delay the night would be lifted from the start, then fall and lift
    expect(NO_SCRIPT_CSS).toContain(".hero-overlay{animation:heroOverlayFade 3s ease-in-out 1.8s both!important}");
    expect(NO_SCRIPT_CSS).toMatch(/\.hero-moon\{animation:hero-moon-set [^}]* forwards!important\}/);
    expect(globals).toMatch(/@keyframes heroOverlayFade \{\s*0%\s*\{ opacity: 1; \}\s*100% \{ opacity: 0; \}/);
    expect(globals).toMatch(/@keyframes hero-moon-set \{/);
  });
});

describe("with reduced motion", () => {
  it("draws no night over the hero at all, so it never waits to lift", () => {
    const block = mediaBlock(globals, "(prefers-reduced-motion: reduce)");
    expect(rule(block, ".hero-overlay, .hero-moon")).toEqual({ display: "none" });
    expect(read("src/components/home/MoonMinimal.tsx")).toContain('className="hero-moon"');
  });
});

describe("the home page starting again", () => {
  it("falls to exactly the night the page opens on: the hero's overlay, stop for stop", () => {
    const stops = (css: string) => [...css.matchAll(/rgb\(var\(--[\w-]+(?:, [\d ]+)?\) \/ ([\d.]+)\) (\d+%)/g)].map((m) => `${m[1]} ${m[2]}`);
    const hero = read("src/components/home/Hero.tsx");
    const overlay = /radial-gradient\(ellipse at center, (rgb[^"]+)"/.exec(hero);
    expect(overlay).not.toBeNull();
    const restart = rule(seasons, ".season-night[data-restart]").background;
    expect(restart).toMatch(/^radial-gradient\(\s*ellipse at center,/);
    expect(stops(restart)).toEqual(stops(overlay![1]));
    expect(stops(restart)).toEqual(["0.85 0%", "0.92 100%"]);
  });

  it("puts the page's own pieces away as the dusk falls, over the dusk's own time", () => {
    const night = read("src/components/season/SeasonNight.tsx");
    const DUSK_MS = Number(/export const DUSK_MS = (\d+);/.exec(night)?.[1]);
    expect(DUSK_MS).toBeGreaterThan(0);
    // so what is left under the night is the landscape the new page opens on
    const away = rule(seasons, ':root[data-night="restart"] :is([data-enter], .hero-late, .flyleaf-late, .cookie-pocket)');
    expect(away).toEqual({ opacity: "0 !important", transition: `opacity ${DUSK_MS / 1000}s ease-in !important` });
    expect(night).toContain('root.dataset.night = "restart"');
  });
});

describe("entrancePlays", () => {
  const media = (matching: string[]) =>
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) => ({ matches: matching.includes(query), media: query }) as MediaQueryList,
    );
  const entrance = (enter: string | null) => {
    const el = document.body.appendChild(document.createElement("div"));
    if (enter !== null) el.style.setProperty(ENTER_PROPERTY, enter);
    return el;
  };

  afterEach(() => {
    document.body.innerHTML = "";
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
    vi.spyOn(window, "matchMedia").mockImplementation(() => {
      throw new Error("no matchMedia");
    });
    expect(entrancePlays("motion", entrance("0"))).toBe(false);
  });
});
