/**
 * The Selected Work book, with turns made instant (reduced motion), so what
 * is checked is where each control takes the reader, not the animation.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/" }));
const track = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, "aria-describedby": describedBy }: { href: string; children: ReactNode; "aria-describedby"?: string }) => (
    <a href={href} aria-describedby={describedBy} data-study>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/browser/use-reduced-motion", () => ({ useReducedMotion: () => true }));
vi.mock("@/lib/analytics", () => ({ EVENTS: { workPageTurned: "work_page_turned" }, track }));

import { projects } from "@/lib/site/projects";
import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { Folio } from "./Folio";
import { ProductShot } from "@/components/work-parts/ProductShot";

/** The words the home page hands the book, as the code has them (no Notion). */
const WORDS = resolveCopy({}, HOME_SLOTS);

let host: HTMLDivElement;
let root: Root;

const region = () => host.querySelector<HTMLElement>('[role="region"]')!;
const book = () => region().firstElementChild as HTMLElement;
const at = () => Number(region().dataset.folioIndex);
/** A button by the name a screen reader gives it: its label, or else its words. */
const button = (name: string) =>
  [...host.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => (b.getAttribute("aria-label") ?? b.textContent!.replace(/\s+/g, " ").trim()) === name
  ) ?? null!;
/** The numeral that turns to a work: named by its numeral, as it reads, and then the work. */
const numeral = (work: string) =>
  [...host.querySelectorAll<HTMLButtonElement>("li > button")].find((b) => b.textContent!.replace(/^[IVXLC]+ /, "") === work) ?? null!;
const click = (el: Element, init: MouseEventInit = {}) =>
  act(() => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, ...init }));
  });
const key = (name: string) =>
  act(() => {
    region().dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
  });
const render = (ui: ReactNode = <Folio words={WORDS} />) => act(() => root.render(ui));

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  nav.pathname = "/";
  track.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await render();
  // jsdom lays nothing out: give the book a width so a click has a side.
  book().getBoundingClientRect = () => ({ left: 0, width: 1000 }) as DOMRect;
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
});

describe("Folio", () => {
  it("opens on the first work, as a labelled carousel", () => {
    expect(region().getAttribute("aria-roledescription")).toBe("carousel");
    expect(region().getAttribute("aria-label")).toBe("Selected work");
    expect(at()).toBe(0);
    expect(host.querySelector('[aria-live="polite"]')!.textContent).toBe(`${projects[0].name}, 1 of ${projects.length}`);
    expect(host.querySelector('[role="group"]')!.getAttribute("aria-label")).toBe(`${projects[0].name}, 1 of ${projects.length}`);
  });

  it("draws each character in its own colours, with no filter to darken it into the paper", () => {
    expect(host.querySelectorAll("img").length).toBeGreaterThan(0);
    expect(host.querySelector("filter, feBlend, feFlood")).toBeNull();
    for (const img of host.querySelectorAll<HTMLImageElement>("img")) expect(img.style.filter).toBe("");
  });

  it("links each work to its case study", () => {
    const hrefs = [...host.querySelectorAll("a[data-study]")].map((a) => a.getAttribute("href"));
    expect(new Set(hrefs)).toEqual(new Set(["/work/starboard"]));
  });

  it("links out to the live work, in a new tab", () => {
    const links = [...host.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]')];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.getAttribute("href")).toBe("https://www.starboardmanifest.com/");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      expect(link.textContent).toBe("Visit starboardmanifest.com");
      expect(link.getAttribute("aria-label")).toBe("Visit starboardmanifest.com (opens in a new tab)");
    }
  });

  it("shows a project on a computer and a phone, each in its frame", async () => {
    const at_ = projects.findIndex((p) => p.id === "sea-buddies");
    await click(numeral(projects[at_].name));
    expect(at()).toBe(at_);
    const links = [...host.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]')].map((a) => a.href);
    expect(links).toContain("https://sea-buddies.deadgoodclub.com/");
    const { desktop, phone } = projects[at_].shots ?? {};
    const alts = [...host.querySelectorAll("[data-device] img")].map((img) => img.getAttribute("alt"));
    expect(alts).toContain(desktop?.alt);
    expect(alts).toContain(phone?.alt);
    expect(host.textContent).toContain("Fig. III: Sea-Buddies, a decorated tank");
  });

  it("says a screenshot is coming in a frame that has none, beside the one it has", async () => {
    const shots = { desktop: { src: "/work/sea-buddies.jpg", alt: "A tank", width: 1440, height: 900 } };
    await render(
      <>
        <ProductShot shots={shots} device="desktop" soon="Coming soon" />
        <ProductShot shots={shots} device="phone" soon="Coming soon" />
      </>,
    );
    const soon = [...host.querySelectorAll("[data-soon]")];
    expect(soon.map((frame) => frame.getAttribute("data-device"))).toEqual(["phone"]);
    expect(soon[0].textContent).toBe("Coming soon");
    expect(host.querySelector('[data-device="desktop"] img')?.getAttribute("alt")).toBe("A tank");
  });

  it("shows a picture set in Notion in place of the code's file, described by its slot, at the width it is shown", async () => {
    const at_ = projects.findIndex((p) => p.id === "sea-buddies");
    const shots = { "sea-buddies": { phone: "/media/token.sig/tank-on-a-phone.png" } };
    await render(<Folio words={{ ...WORDS, "book.project.sea-buddies.shot.phone": "A tank, new" }} shots={shots} />);
    await click(numeral(projects[at_].name));
    const phones = [...host.querySelectorAll<HTMLImageElement>('[data-device="phone"] img')].filter((img) => img.alt === "A tank, new");
    expect(phones.length).toBeGreaterThan(0);
    for (const img of phones) {
      // through the media route, at the widths it is shown, never the upload as it is
      expect(img.getAttribute("src")).toBe("/media/token.sig/tank-on-a-phone.png?w=1280");
      expect(img.getAttribute("srcset")).toContain("/media/token.sig/tank-on-a-phone.png?w=256 256w");
      expect(img.getAttribute("sizes")).toBeTruthy();
    }
    // the computer's frame keeps the code's file
    const desktops = [...host.querySelectorAll<HTMLImageElement>('[data-device="desktop"] img')].map((img) => img.getAttribute("src"));
    expect(desktops).toContain(projects[at_].shots?.desktop?.src);
  });

  it("shows both of a case study's pictures from Notion when both are set there", async () => {
    await render(<Folio words={WORDS} ids={["starboard", "repothem"]} shots={{ starboard: { desktop: "/media/a.sig/board.png", phone: "/media/b.sig/board-phone.png" } }} />);
    const srcs = (device: string) => [...host.querySelectorAll(`[data-device="${device}"] img`)].map((img) => img.getAttribute("src"));
    expect(srcs("desktop")).toContain("/media/a.sig/board.png?w=1280");
    expect(srcs("phone")).toContain("/media/b.sig/board-phone.png?w=1280");
    expect(srcs("desktop").some((src) => src?.startsWith("/work/starboard"))).toBe(false);
    expect(host.textContent).toContain("Fig. I: Starboard Manifest, the home screen on web and phone");
  });

  it("turns with the arrows under the book, which stop at each end", async () => {
    expect(button("Previous page").disabled).toBe(true);
    await click(button("Next page"));
    expect(at()).toBe(1);
    expect(button("Previous page").disabled).toBe(false);
    const last = projects.length - 1;
    for (let i = 1; i < last; i++) await click(button("Next page"));
    expect(at()).toBe(last);
    expect(button("Next page").disabled).toBe(true);
    await click(button("Next page"));
    expect(at()).toBe(last);
  });

  it("jumps to a work by its numeral and marks it current", async () => {
    await click(numeral(projects[2].name));
    expect(at()).toBe(2);
    expect(numeral(projects[2].name).getAttribute("aria-current")).toBe("true");
    expect(numeral(projects[0].name).getAttribute("aria-current")).toBeNull();
    // named by the numeral it shows, then the work, with no label over its words (WCAG 2.5.3)
    expect(numeral(projects[2].name).getAttribute("aria-label")).toBeNull();
    expect(numeral(projects[2].name).textContent).toBe(`III ${projects[2].name}`);
  });

  it("turns with the keyboard", async () => {
    await key("ArrowRight");
    expect(at()).toBe(1);
    await key("ArrowLeft");
    expect(at()).toBe(0);
    await key("ArrowLeft");
    expect(at()).toBe(0);
    await key("End");
    expect(at()).toBe(projects.length - 1);
    await key("Home");
    expect(at()).toBe(0);
  });

  it("turns forward on a click on the right of the book and back on the left", async () => {
    await click(book(), { clientX: 800 });
    expect(at()).toBe(1);
    await click(book(), { clientX: 200 });
    expect(at()).toBe(0);
  });

  it("does not turn when the click is on the case study link", async () => {
    for (const link of [host.querySelector("a[data-study]")!, host.querySelector('a[target="_blank"]')!]) {
      link.addEventListener("click", (event) => event.preventDefault());
      await click(link, { clientX: 800 });
      expect(at()).toBe(0);
    }
  });

  it("turns from the catchword that names the next work", async () => {
    await click(button(`${WORDS["book.catch.next"]} ${projects[1].name}`));
    expect(at()).toBe(1);
  });

  it("reports each turn, and how it was made", async () => {
    await click(button("Next page"));
    await key("ArrowRight");
    expect(track.mock.calls).toEqual([
      ["work_page_turned", { project: projects[1].name, project_index: 1, method: "nav" }],
      ["work_page_turned", { project: projects[2].name, project_index: 2, method: "key" }],
    ]);
  });

  it("says what Notion says: the book's words and each project's", async () => {
    await render(
      <Folio
        words={{
          ...WORDS,
          "book.label": "The work",
          "book.read": "Open the study",
          "book.nav.next": "Onwards",
          "book.project.starboard.name": "Starboard, from Notion",
          "book.project.starboard.hook": "A hook an editor wrote.",
        }}
      />
    );
    expect(region().getAttribute("aria-label")).toBe("The work");
    expect(host.querySelector("h3")!.textContent).toBe("Starboard, from Notion");
    expect(host.textContent).toContain("A hook an editor wrote.");
    expect(host.querySelector("a[data-study]")!.textContent).toBe("Open the study");
    // named by its own words, and described by the work's name, the page's heading
    const study = host.querySelector("a[data-study]")!;
    expect(study.getAttribute("aria-label")).toBeNull();
    expect(document.getElementById(study.getAttribute("aria-describedby")!)!.textContent).toBe("Starboard, from Notion");
    await click(button("Onwards"));
    expect(at()).toBe(1);
  });

  it("holds the case studies set in Notion, in that order, and no others", async () => {
    // the home page hands the book its order (src/lib/site/book.ts)
    const ids = ["repothem", "starboard", "sea-buddies"];
    await render(<Folio words={WORDS} ids={ids} />);
    const name = (id: string) => projects.find((p) => p.id === id)!.name;
    expect(host.querySelector('[aria-live="polite"]')!.textContent).toBe(`${name("repothem")}, 1 of 3`);
    // one numeral per work, in that order
    for (const [i, id] of ids.entries()) {
      await click(numeral(name(id)));
      expect(at()).toBe(i);
    }
    expect(numeral(name("deadgoodclub"))).toBeNull();
    expect([...host.querySelectorAll("a[data-study]")].map((a) => a.getAttribute("href"))).toContain("/work/sea-buddies");
    await click(button("Next page"));
    expect(at()).toBe(2);
  });

  it("rests on a study's own page only when the book holds it", async () => {
    await render(<Folio words={WORDS} ids={["repothem", "starboard"]} />);
    nav.pathname = "/work/starboard";
    await render(<Folio words={WORDS} ids={["repothem", "starboard"]} />);
    expect(at()).toBe(1);
    // a study left out of the book leaves it where it was
    nav.pathname = "/work/deadgoodclub";
    await render(<Folio words={WORDS} ids={["repothem", "starboard"]} />);
    expect(at()).toBe(1);
  });

  it("draws every story page again inside the book, unheard and out of reach, to size it by", () => {
    const copies = [...host.querySelectorAll<HTMLElement>('[aria-hidden="true"]')].find((el) => el.querySelector("h3"))!;
    expect(copies).toBeDefined();
    // not inert: that marks the page in the air, and only it
    expect(copies.hasAttribute("inert")).toBe(false);
    expect([...copies.querySelectorAll("h3")].map((h) => h.textContent)).toEqual(projects.map((p) => p.name));
    // pictures of pages, not pages: nothing in them is a link or a button
    expect(copies.querySelector("a, button")).toBeNull();
    // in the book, as the one thing laid out in flow, so the book is as tall
    // as they are: in CSS, with no height set by script (jsdom lays nothing out)
    expect(copies.parentElement!.className).toMatch(/^_book_/);
    expect(copies.className).toMatch(/^_sizer_/);
    expect(region().getAttribute("style")).toBeNull();
  });

  it("rests on the work whose case study is open over it", async () => {
    nav.pathname = "/work/deadgoodclub";
    await render();
    expect(at()).toBe(projects.findIndex((p) => p.id === "deadgoodclub"));
  });
});
