/**
 * The keeper reads the head the server sent as it loads, and after each
 * navigation takes out what React left of it and replaced, including tags
 * the next page streams in after the page itself.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/field-notes" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

/** A head tag as React draws one: marked with a key of its own. */
function drawn(html: string): Element {
  const holder = document.createElement("template");
  holder.innerHTML = html;
  return Object.assign(holder.content.firstElementChild!, { "__reactFiber$test": {} });
}

const canonicals = () => [...document.head.querySelectorAll('link[rel="canonical"]')].map((link) => link.getAttribute("href"));

let root: Root;
let host: HTMLElement;

async function mount() {
  // the module reads the served head as it loads, so it loads after the head is in place
  vi.resetModules();
  const { HeadKeeper } = await import("./HeadKeeper");
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  const draw = () => act(() => root.render(<HeadKeeper />));
  await draw();
  return draw;
}

beforeEach(() => {
  nav.pathname = "/field-notes";
  document.head.innerHTML = '<title>Field Notes · Denot</title><link rel="canonical" href="https://denot.app/field-notes"><meta name="theme-color" content="#ECDBA9">';
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("HeadKeeper", () => {
  it("leaves the first page's head as the server sent it", async () => {
    await mount();
    expect(canonicals()).toEqual(["https://denot.app/field-notes"]);
  });

  it("after a navigation, takes out the first page's canonical and title once the new page's own are drawn", async () => {
    const draw = await mount();
    document.head.append(drawn("<title>Haunting the grid · Field Notes · Denot</title>"), drawn('<link rel="canonical" href="https://denot.app/field-notes/haunting-the-grid">'));
    nav.pathname = "/field-notes/haunting-the-grid";
    await draw();
    expect(canonicals()).toEqual(["https://denot.app/field-notes/haunting-the-grid"]);
    expect([...document.head.querySelectorAll("title")].map((title) => title.textContent)).toEqual(["Haunting the grid · Field Notes · Denot"]);
    expect(document.head.querySelector('meta[name="theme-color"]')).not.toBeNull();
  });

  it("takes them out when the new page's tags stream in after the page", async () => {
    const draw = await mount();
    nav.pathname = "/field-notes/haunting-the-grid";
    await draw();
    expect(canonicals()).toEqual(["https://denot.app/field-notes"]);
    await act(async () => {
      document.head.append(drawn('<link rel="canonical" href="https://denot.app/field-notes/haunting-the-grid">'));
      await Promise.resolve();
    });
    expect(canonicals()).toEqual(["https://denot.app/field-notes/haunting-the-grid"]);
  });

  it("stops watching once it is gone", async () => {
    const draw = await mount();
    nav.pathname = "/field-notes/haunting-the-grid";
    await draw();
    act(() => root.unmount());
    await act(async () => {
      document.head.append(drawn('<link rel="canonical" href="https://denot.app/field-notes/haunting-the-grid">'));
      await Promise.resolve();
    });
    expect(canonicals()).toHaveLength(2);
    root = createRoot(host);
  });
});
