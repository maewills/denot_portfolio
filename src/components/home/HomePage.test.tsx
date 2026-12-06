/**
 * The home page's order and its Selected Work section: the sections in
 * their places, each handed the page's words, the book handed its works and
 * their pictures, and the drift told when the screen is a phone's.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import type { Words } from "@/lib/copy/words";

const screen = vi.hoisted(() => ({ mobile: false }));
vi.mock("@/lib/hooks/use-is-mobile", () => ({ useIsMobile: () => screen.mobile }));
vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
// each section stands in by name, showing one of the words it was handed
const piece = vi.hoisted(() => (name: string) => function Piece({ words }: { words?: Record<string, string> }) {
  return <i data-piece={name} data-said={words?.["work.title"]} />;
});
vi.mock("@/components/Nav", () => ({ Nav: ({ words, home }: { words: Words; home?: boolean }) => <i data-piece="Nav" data-home={String(home)} data-said={words["work.title"]} /> }));
vi.mock("@/components/home/Hero", () => ({ Hero: piece("Hero") }));
vi.mock("@/components/home/Intro", () => ({ Intro: piece("Intro") }));
vi.mock("@/components/home/HowWeWork", () => ({ HowWeWork: piece("HowWeWork") }));
vi.mock("@/components/home/BeforeAfterSlider", () => ({ BeforeAfterSlider: piece("BeforeAfterSlider") }));
vi.mock("@/components/Footer", () => ({ Footer: piece("Footer") }));
vi.mock("@/components/UnderLeafSection", () => ({ UnderLeafSection: piece("UnderLeafSection") }));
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

const WORDS = { ...resolveCopy({}, HOME_SLOTS), "work.title": "Things I made", "work.label": "Work", "work.all": "All of it" };

let root: Root;
let host: HTMLDivElement;
const pieces = () => [...host.querySelectorAll<HTMLElement>("[data-piece]")];
const named = (name: string) => host.querySelector<HTMLElement>(`[data-piece="${name}"]`)!;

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
    expect(pieces().map((p) => p.dataset.piece)).toEqual([
      "TwinklingStars",
      "SeasonalParticles",
      "FestiveBat",
      "Nav",
      "Hero",
      "Intro",
      "Folio",
      "HowWeWork",
      "BeforeAfterSlider",
      "Footer",
      "UnderLeafSection",
    ]);
    const main = host.querySelector("main")!;
    for (const name of ["Hero", "Intro", "Folio", "HowWeWork", "BeforeAfterSlider"]) expect(main.contains(named(name)), name).toBe(true);
    for (const name of ["Nav", "Footer", "UnderLeafSection"]) expect(main.contains(named(name)), name).toBe(false);
  });

  it("hands every section the page's words, and tells the nav it is on the home page", () => {
    act(() => root.render(<HomePage words={WORDS} />));
    for (const name of ["Nav", "Hero", "Intro", "Folio", "HowWeWork", "BeforeAfterSlider", "UnderLeafSection"]) {
      expect(named(name).dataset.said, name).toBe("Things I made");
    }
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
