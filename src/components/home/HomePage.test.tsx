/**
 * The home page's order and its Selected Work section: the sections in
 * their places, each handed the page's words, the book handed its works and
 * their pictures, and the drift told when the screen is a phone's.
 *
 * The light sections are drawn as they are and found by their landmarks; only
 * what moves or paints by script (the hero, the nav, the book, the stars and
 * drift, the motion hooks, the scenery) stands in. e2e/site-pages.spec.ts
 * draws the whole page.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import type { Words } from "@/lib/copy/words";

const screen = vi.hoisted(() => ({ mobile: false }));
vi.mock("@/lib/browser/use-is-mobile", () => ({ useIsMobile: () => screen.mobile }));
vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/motion/use-scroll-entrance", () => ({ useScrollEntrance: () => {} }));
vi.mock("@/lib/motion/use-seen", () => ({ useSeen: () => {} }));
vi.mock("@/components/home/use-slide-edge", () => ({ useSlideEdge: () => ({ dragging: false }) }));
vi.mock("@/components/home/use-words-end", () => ({ useWordsEnd: () => {} }));
vi.mock("@/components/season/Decorations", () => ({ Decorations: () => null }));
vi.mock("@/components/season/GroundGlow", () => ({ GroundGlow: () => null }));
// each section stands in by name, showing one of the words it was handed
const piece = vi.hoisted(() => (name: string) => function Piece({ words }: { words?: Record<string, string> }) {
  return <i data-piece={name} data-said={words?.["work.title"]} />;
});
vi.mock("@/components/chrome/Nav", () => ({ Nav: ({ words, home }: { words: Words; home?: boolean }) => <i data-piece="Nav" data-home={String(home)} data-said={words["work.title"]} /> }));
vi.mock("@/components/home/Hero", () => ({ Hero: piece("Hero") }));
vi.mock("@/components/season/FestiveBat", () => ({ FestiveBat: piece("FestiveBat") }));
vi.mock("@/components/home/TwinklingStars", () => ({ TwinklingStars: piece("TwinklingStars") }));
vi.mock("@/components/season/SeasonalParticles", () => ({
  SeasonalParticles: ({ isMobile }: { isMobile: boolean }) => <i data-piece="SeasonalParticles" data-mobile={String(isMobile)} />,
}));
vi.mock("@/components/folio/Folio", () => ({
  Folio: ({ words, ids, shots }: { words: Words; ids?: readonly string[]; shots?: unknown }) => (
    <i data-piece="Folio" data-said={words["work.title"]} data-ids={ids?.join(",")} data-shots={JSON.stringify(shots)} />
  ),
}));

import { HomePage } from "./HomePage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WORDS = {
  ...resolveCopy({}, HOME_SLOTS),
  "work.title": "Things I made",
  "work.label": "Work",
  "work.all": "All of it",
  "intro.title": "Hello from the intro",
  "about.label": "How I work, said here",
  "xd.before.1": "Before, said here",
  "footer.nav": "The foot of the page",
};

/** Each section of the page by its landmark, the stand-ins by name. */
const LANDMARKS: Record<string, string> = {
  Intro: "section#intro",
  Folio: '[data-piece="Folio"]',
  HowWeWork: "section#about",
  BeforeAfterSlider: "section#experience-design",
  Footer: "footer",
  UnderLeafSection: 'section:has(> div > nav[data-track-location="footer"])',
};

let root: Root;
let host: HTMLDivElement;
const named = (name: string) => host.querySelector<HTMLElement>(LANDMARKS[name] ?? `[data-piece="${name}"]`)!;
/** The page's pieces in the order they are drawn. */
const order = (names: string[]) =>
  [...names].sort((a, b) => (named(a).compareDocumentPosition(named(b)) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

beforeEach(() => {
  screen.mobile = false;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("HomePage", () => {
  it("lays the page out in order, the sections inside its main", () => {
    act(() => root.render(<HomePage words={WORDS} />));
    const page = ["TwinklingStars", "SeasonalParticles", "FestiveBat", "Nav", "Hero", "Intro", "Folio", "HowWeWork", "BeforeAfterSlider", "Footer", "UnderLeafSection"];
    for (const name of page) expect(named(name), name).not.toBeNull();
    expect(order([...page].reverse())).toEqual(page);
    const main = host.querySelector("main")!;
    for (const name of ["Hero", "Intro", "Folio", "HowWeWork", "BeforeAfterSlider"]) expect(main.contains(named(name)), name).toBe(true);
    for (const name of ["Nav", "Footer", "UnderLeafSection"]) expect(main.contains(named(name)), name).toBe(false);
  });

  it("hands every section the page's words, and tells the nav it is on the home page", () => {
    act(() => root.render(<HomePage words={WORDS} />));
    for (const name of ["Nav", "Hero", "Folio"]) expect(named(name).dataset.said, name).toBe("Things I made");
    expect(named("Intro").textContent).toContain("Hello from the intro");
    expect(named("HowWeWork").textContent).toContain("How I work, said here");
    expect(named("BeforeAfterSlider").textContent).toContain("Before, said here");
    expect(named("UnderLeafSection").querySelector("nav")!.getAttribute("aria-label")).toBe("The foot of the page");
    expect(named("Nav").dataset.home).toBe("true");
  });

  it("heads the Selected Work section in its words, and links on to all the work", () => {
    act(() => root.render(<HomePage words={WORDS} />));
    const section = host.querySelector<HTMLElement>("section#work")!;
    expect(section.hasAttribute("data-festive-nudge")).toBe(true);
    expect(section.querySelector(".section-label")!.textContent).toBe("Work");
    expect(section.querySelector("h2")!.textContent).toBe("Things I made");
    const all = section.querySelector<HTMLAnchorElement>("a.pg-more-link")!;
    expect(all.getAttribute("href")).toBe("/work");
    expect(all.textContent).toBe("All of it →");
    // the words underlined in pencil, the arrow after them
    expect(all.querySelector(".pencil-underline")?.textContent).toBe("All of it");
  });

  it("hands the book its works in order and their pictures", () => {
    const shots = { lantern: { desktop: { src: "/media/x", alt: "x", remote: true } } };
    act(() => root.render(<HomePage words={WORDS} book={["b", "a"]} shots={shots as never} />));
    expect(named("Folio").dataset.ids).toBe("b,a");
    expect(JSON.parse(named("Folio").dataset.shots!)).toEqual(shots);
  });

  it("tells the drift whether the screen is a phone's", () => {
    act(() => root.render(<HomePage words={WORDS} />));
    expect(named("SeasonalParticles").dataset.mobile).toBe("false");
    screen.mobile = true;
    act(() => root.render(<HomePage words={{ ...WORDS }} />));
    expect(named("SeasonalParticles").dataset.mobile).toBe("true");
  });
});
