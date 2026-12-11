/**
 * The Ko-fi button on the Sponsor page: a link to Ko-fi until it is pressed,
 * then Ko-fi's own panel in a popup over the page, the page held still
 * beneath, nothing from Ko-fi before the press.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { KofiPopup } from "./KofiPopup";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const HREF = "https://ko-fi.com/maewills";
const PANEL = "https://ko-fi.com/maewills/?hidefeed=true&widget=true&embed=true&preview=true";
const LABEL = DEFAULT_COPY["support.way.kofi"];
const LABELS = { title: DEFAULT_COPY["support.ui.kofi.title"], close: DEFAULT_COPY["support.ui.kofi.close"] };

// jsdom has <dialog> but not its modal: stand in for the browser's
const native = { showModal: HTMLDialogElement.prototype.showModal, close: HTMLDialogElement.prototype.close };
let modal = 0;
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    modal++;
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});
afterAll(() => Object.assign(HTMLDialogElement.prototype, native));

let root: Root | null = null;

function render() {
  const page = document.createElement("main");
  const host = page.appendChild(document.createElement("div"));
  const after = page.appendChild(document.createElement("p"));
  document.body.appendChild(page);
  root = createRoot(host);
  act(() => root!.render(<KofiPopup href={HREF} panel={PANEL} label={LABEL} labels={LABELS} className="btn btn-primary pg-sponsor-way" />));
  const link = host.querySelector("a")!;
  const dialog = host.querySelector("dialog")!;
  return { host, link, dialog, after };
}

/** A press on the link, as a browser would send it; true if the page let it through. */
function press(link: HTMLElement, init: MouseEventInit = {}): boolean {
  let allowed = true;
  act(() => {
    allowed = link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init }));
  });
  return allowed;
}

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("style");
  modal = 0;
});

describe("the Ko-fi button", () => {
  it("is a link to the Ko-fi page, with Ko-fi's mark, saying it opens a popup", () => {
    const { link, dialog } = render();
    expect(link.getAttribute("href")).toBe(HREF);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener");
    expect(link.getAttribute("data-support")).toBe("kofi");
    expect(link.getAttribute("aria-haspopup")).toBe("dialog");
    expect(link.className).toBe("btn btn-primary pg-sponsor-way");
    expect(link.textContent).toBe(LABEL);
    expect(link.querySelector("svg[data-icon='kofi']")).not.toBeNull();
    expect(dialog.open).toBe(false);
  });

  it("loads nothing from Ko-fi until it is pressed", () => {
    const { host } = render();
    expect(host.querySelector("iframe")).toBeNull();
    expect(host.innerHTML).not.toContain("embed=true");
  });

  it("opens Ko-fi's panel in a popup over the page, named, the keyboard's focus on Close", () => {
    const { link, dialog } = render();
    expect(press(link)).toBe(false);
    expect(modal).toBe(1);
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute("aria-label")).toBe(LABELS.title);
    const frame = dialog.querySelector("iframe")!;
    expect(frame.getAttribute("src")).toBe(PANEL);
    expect(frame.getAttribute("title")).toBe(LABELS.title);
    expect(frame.getAttribute("allow")).toBe("payment");
    // on Close, where Escape still reaches the popup; Tab goes on into the form
    const close = dialog.querySelector("button")!;
    expect(document.activeElement).toBe(close);
    expect(close.compareDocumentPosition(frame) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // the bar names it, for the eye: a screen reader has the dialog's name
    const name = dialog.querySelector(".pg-kofi-name")!;
    expect(name.textContent).toBe(LABEL);
    expect(name.getAttribute("aria-hidden")).toBe("true");
    expect(close.textContent).toBe(LABELS.close);
  });

  it("holds the page still and out of reach while it is open, and lets go as it closes", () => {
    const { link, dialog, after } = render();
    press(link);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(after.hasAttribute("inert")).toBe(true);
    expect(link.hasAttribute("inert")).toBe(true);
    expect(dialog.hasAttribute("inert")).toBe(false);

    act(() => dialog.querySelector("button")!.click());
    expect(dialog.open).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    expect(after.hasAttribute("inert")).toBe(false);
    expect(link.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(link);
  });

  it("closes on Escape (the browser's own close), giving the focus back", () => {
    const { link, dialog } = render();
    press(link);
    act(() => dialog.close());
    expect(dialog.open).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.activeElement).toBe(link);
  });

  it("closes on a press on the shade around the card, not on the card", () => {
    const { link, dialog } = render();
    press(link);
    act(() => dialog.querySelector<HTMLElement>(".pg-kofi-card")!.click());
    expect(dialog.open).toBe(true);
    act(() => dialog.querySelector<HTMLElement>(".pg-kofi-bar")!.click());
    expect(dialog.open).toBe(true);
    act(() => dialog.click());
    expect(dialog.open).toBe(false);
  });

  it("keeps Ko-fi's panel when closed, so opening it again keeps what was typed", () => {
    const { link, dialog } = render();
    press(link);
    const frame = dialog.querySelector("iframe")!;
    act(() => dialog.querySelector("button")!.click());
    expect(dialog.querySelector("iframe")).toBe(frame);
    press(link);
    expect(modal).toBe(2);
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector("iframe")).toBe(frame);
    expect(document.activeElement).toBe(dialog.querySelector("button"));
  });

  it("shows the panel once Ko-fi has drawn it, and not before", () => {
    const { link, dialog } = render();
    press(link);
    const frame = dialog.querySelector("iframe")!;
    expect(frame.hasAttribute("data-ready")).toBe(false);
    act(() => {
      frame.dispatchEvent(new Event("load"));
    });
    expect(frame.hasAttribute("data-ready")).toBe(true);
  });

  it.each([
    ["the middle button", { button: 1 }],
    ["Cmd", { metaKey: true }],
    ["Ctrl", { ctrlKey: true }],
    ["Shift", { shiftKey: true }],
    ["Alt", { altKey: true }],
  ])("leaves a press with %s to the browser: Ko-fi in a new tab or window", (_, init) => {
    const { link, dialog, host } = render();
    expect(press(link, init)).toBe(true);
    expect(modal).toBe(0);
    expect(dialog.open).toBe(false);
    expect(host.querySelector("iframe")).toBeNull();
  });
});
