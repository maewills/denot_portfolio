/**
 * The Selected Works book, with turns made instant (reduced motion), so what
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
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("framer-motion", () => ({ useReducedMotion: () => true }));
vi.mock("@/lib/analytics", () => ({ EVENTS: { workPageTurned: "work_page_turned" }, track }));

import { projects } from "@/data/projects";
import { Folio } from "./Folio";

let host: HTMLDivElement;
let root: Root;

const region = () => host.querySelector<HTMLElement>('[role="region"]')!;
const book = () => region().firstElementChild as HTMLElement;
const at = () => Number(region().dataset.folioIndex);
const button = (name: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
const click = (el: Element, init: MouseEventInit = {}) =>
  act(() => {
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, ...init }));
  });
const key = (name: string) =>
  act(() => {
    region().dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true }));
  });
const render = (ui: ReactNode = <Folio />) => act(() => root.render(ui));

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
    expect(region().getAttribute("aria-label")).toBe("Selected works");
    expect(at()).toBe(0);
    expect(host.querySelector('[aria-live="polite"]')!.textContent).toBe(`${projects[0].name}, 1 of ${projects.length}`);
    expect(host.querySelector('[role="group"]')!.getAttribute("aria-label")).toBe(`${projects[0].name}, 1 of ${projects.length}`);
  });

  it("links each work to its case study", () => {
    const hrefs = [...host.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(new Set(hrefs)).toEqual(new Set(["/work/starboard"]));
  });

  it("turns with the arrows under the book, which stop at each end", async () => {
    expect(button("Previous work").disabled).toBe(true);
    await click(button("Next work"));
    expect(at()).toBe(1);
    expect(button("Previous work").disabled).toBe(false);
    await click(button("Next work"));
    await click(button("Next work"));
    expect(at()).toBe(3);
    expect(button("Next work").disabled).toBe(true);
    await click(button("Next work"));
    expect(at()).toBe(3);
  });

  it("jumps to a work by its numeral and marks it current", async () => {
    await click(button(projects[2].name));
    expect(at()).toBe(2);
    expect(button(projects[2].name).getAttribute("aria-current")).toBe("true");
    expect(button(projects[0].name).getAttribute("aria-current")).toBeNull();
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
    const link = host.querySelector("a")!;
    link.addEventListener("click", (event) => event.preventDefault());
    await click(link, { clientX: 800 });
    expect(at()).toBe(0);
  });

  it("turns from the catchword that names the next work", async () => {
    await click(button(`Next work: ${projects[1].name}`));
    expect(at()).toBe(1);
  });

  it("reports each turn, and how it was made", async () => {
    await click(button("Next work"));
    await key("ArrowRight");
    expect(track.mock.calls).toEqual([
      ["work_page_turned", { project: projects[1].name, project_index: 1, method: "nav" }],
      ["work_page_turned", { project: projects[2].name, project_index: 2, method: "key" }],
    ]);
  });

  it("rests on the work whose case study is open over it", async () => {
    nav.pathname = "/work/deadgoodclub";
    await render(<Folio />);
    expect(at()).toBe(projects.findIndex((p) => p.id === "deadgoodclub"));
  });
});
