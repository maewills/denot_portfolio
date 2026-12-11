/**
 * The footer strip: the site's pages as words, her address and profiles as
 * marks (ink dropped where one is pressed), the signature, and the legal
 * links with the cookie settings, all in their slots' words.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resolveCopy } from "@/lib/copy/slots";
import { FRAME_SLOTS } from "@/lib/copy/surfaces";
import { PERSON, PROFILES } from "@/lib/site/person";

const motion = vi.hoisted(() => ({ reduced: false, dropRipple: vi.fn() }));
vi.mock("@/lib/motion/use-scroll-entrance", () => ({ useScrollEntrance: () => {} }));
vi.mock("@/lib/motion/use-seen", () => ({ useSeen: () => {} }));
vi.mock("@/lib/motion/ripple", () => ({ dropRipple: (...args: unknown[]) => motion.dropRipple(...args) }));
vi.mock("@/lib/browser/reduced-motion", () => ({ prefersReducedMotion: () => motion.reduced }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a> }));

import { UnderLeafSection } from "./UnderLeafSection";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WORDS = resolveCopy({}, FRAME_SLOTS);

let root: Root;
let host: HTMLDivElement;
const press = (target: Element, button = 0) =>
  act(() => {
    const event = new MouseEvent("pointerdown", { bubbles: true, button, clientX: 5, clientY: 6 });
    target.dispatchEvent(event);
  });

beforeEach(() => {
  motion.reduced = false;
  motion.dropRipple = vi.fn();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root.render(<UnderLeafSection words={WORDS} />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("UnderLeafSection", () => {
  it("is the page's footer landmark, its focus rings drawn in paper on its dark band", () => {
    const strip = host.firstElementChild!;
    expect(strip.tagName).toBe("SECTION");
    expect(strip.getAttribute("role")).toBe("contentinfo");
    // globals.css, .footer-strip :focus-visible
    expect(strip.classList.contains("footer-strip")).toBe(true);
  });

  it("lists the site's pages in order, a fleuron between each two", () => {
    const nav = host.querySelector("nav.footer-links")!;
    expect(nav.getAttribute("aria-label")).toBe(WORDS["footer.nav"]);
    expect(nav.getAttribute("data-track-location")).toBe("footer");
    const links = [...nav.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/about", "/work", "/cv", "/art", "/field-notes", "/links", "/sponsor"]);
    expect(links.map((a) => a.textContent)).toEqual(
      (["about", "work", "cv", "art", "fieldNotes", "links", "support"] as const).map((k) => WORDS[`footer.links.${k}`]),
    );
    expect(nav.querySelectorAll(".footer-mark")).toHaveLength(links.length - 1);
    expect(nav.lastElementChild!.tagName).toBe("A");
  });

  it("gives her address first, then her profiles, each mark named and tipped by its slot", () => {
    const marks = [...host.querySelectorAll<HTMLAnchorElement>(".footer-social a")];
    expect(marks.map((a) => a.getAttribute("href"))).toEqual([`mailto:${PERSON.email}`, ...PROFILES.map((p) => p.href)]);
    const names = [WORDS["footer.links.email"], ...PROFILES.map((p) => WORDS[`profile.social.${p.id}.label`])];
    expect(marks.map((a) => a.getAttribute("aria-label"))).toEqual(names);
    expect(marks.map((a) => a.parentElement!.getAttribute("data-tip"))).toEqual(names);
    expect(marks.map((a) => a.parentElement!.style.getPropertyValue("--j"))).toEqual(marks.map((_, j) => String(j)));
    expect(marks.map((a) => a.querySelector("svg")!.getAttribute("data-icon"))).toEqual(["mail", ...PROFILES.map((p) => p.id)]);
    expect(marks[0].hasAttribute("target")).toBe(false);
    marks.slice(1).forEach((a, i) => {
      expect(a.getAttribute("rel")).toBe("me noopener");
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("data-social")).toBe(PROFILES[i].id);
    });
  });

  it("drops ink in a mark where it is pressed", () => {
    const mark = host.querySelectorAll(".footer-icon")[1];
    press(mark.querySelector("svg")!);
    expect(motion.dropRipple).toHaveBeenCalledTimes(1);
    const [where, event, className] = motion.dropRipple.mock.calls[0];
    expect(where).toBe(mark);
    expect(event).toMatchObject({ clientX: 5, clientY: 6 });
    expect(className).toBe("footer-ripple");
  });

  it("drops no ink off a mark, for another button, or for a visitor who asks for less motion", () => {
    press(host.querySelector(".footer-social")!);
    press(host.querySelector(".footer-icon")!, 2);
    motion.reduced = true;
    press(host.querySelector(".footer-icon")!);
    expect(motion.dropRipple).not.toHaveBeenCalled();
  });

  it("ends with the signature, the stack, the copyright and the legal links with cookie settings", () => {
    expect(host.querySelector(".footer-sign")!.getAttribute("aria-hidden")).toBe("true");
    expect(host.querySelector(".footer-mw")!.textContent).toContain(WORDS["footer.sigil"]);
    const text = host.textContent!;
    expect(text).toContain(WORDS["footer.stack"]);
    expect(text).toContain(WORDS["footer.copyright"]);
    const legal = host.querySelector('a[href="/privacy"]')!.parentElement!;
    expect([...legal.children].filter((el) => el.tagName !== "SPAN").map((el) => el.textContent)).toEqual([
      WORDS["footer.legal.privacy"],
      WORDS["footer.legal.terms"],
      WORDS["cookie.settings"],
    ]);
    expect(legal.querySelector("button")!.style.textDecoration).toBe("none");
  });
});
