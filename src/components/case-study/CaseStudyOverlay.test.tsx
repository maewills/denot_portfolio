/**
 * A case study opened over the book (src/components/case-study/CaseStudyOverlay.tsx):
 * a native modal dialog, opened as it mounts, named by the study's heading.
 * The back button, Escape and a click on the backdrop all go Back in the
 * browser, which is what closes it; it closes itself when it goes.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ back: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { CaseStudyOverlay } from "./CaseStudyOverlay";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom has <dialog> but not its modal: stand in for the browser's
const native = { showModal: HTMLDialogElement.prototype.showModal, close: HTMLDialogElement.prototype.close };
const calls = { showModal: 0, close: 0 };
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    calls.showModal++;
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    calls.close++;
    this.removeAttribute("open");
  };
});
afterAll(() => Object.assign(HTMLDialogElement.prototype, native));

let root: Root | null;
let host: HTMLElement;

beforeEach(() => {
  calls.showModal = 0;
  calls.close = 0;
  router.back.mockReset();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() =>
    root!.render(
      <CaseStudyOverlay name="Starboard" titleId="study-title" backLabel="Back to the book">
        <h2 id="study-title">Starboard</h2>
        <p className="inside">The story.</p>
      </CaseStudyOverlay>,
    ),
  );
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  document.body.innerHTML = "";
});

const dialog = () => host.querySelector("dialog")!;
const back = () => dialog().querySelector("button")!;

describe("CaseStudyOverlay", () => {
  it("opens as a modal dialog as it mounts, named by the study's heading", () => {
    expect(calls.showModal).toBe(1);
    expect(dialog().open).toBe(true);
    expect(dialog().getAttribute("aria-labelledby")).toBe("study-title");
    // the page's smooth scrolling leaves the panel to scroll natively
    expect(dialog().hasAttribute("data-lenis-prevent")).toBe(true);
    expect(dialog().querySelector("[data-case-study-panel] .inside")!.textContent).toBe("The story.");
  });

  it("names its back button with the slot's words, the arrow hidden, and the study in the bar for the eye only", () => {
    expect(back().getAttribute("type")).toBe("button");
    expect(back().textContent).toBe("←Back to the book");
    expect(back().querySelector('[aria-hidden="true"]')!.textContent).toBe("←");
    const name = [...dialog().querySelectorAll('span[aria-hidden="true"]')].find((el) => el.textContent === "Starboard");
    expect(name).toBeDefined();
  });

  it("goes Back when its back button is pressed", () => {
    act(() => back().click());
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it("goes Back on Escape, rather than letting the dialog close itself", () => {
    const cancel = new Event("cancel", { cancelable: true });
    act(() => void dialog().dispatchEvent(cancel));
    expect(cancel.defaultPrevented).toBe(true);
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(true);
  });

  it("goes Back on a click on the backdrop, but not on one inside the panel", () => {
    act(() => (dialog().querySelector(".inside") as HTMLElement).click());
    expect(router.back).not.toHaveBeenCalled();
    act(() => dialog().click());
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it("gives the focus back to what opened it when it goes, unless the focus has a place already", () => {
    if (root) act(() => root!.unmount());
    const draw = () => {
      host = document.body.appendChild(document.createElement("div"));
      root = createRoot(host);
      act(() => root!.render(<CaseStudyOverlay name="Starboard" titleId="study-title" backLabel="Back"><h2 id="study-title">Starboard</h2></CaseStudyOverlay>));
    };
    // the book's Read link, pressed
    const link = document.body.appendChild(document.createElement("a"));
    link.href = "/work/starboard";
    link.focus();
    draw();
    // the panel takes the focus, and is taken out of the page by going Back
    back().focus();
    act(() => root!.unmount());
    root = null;
    expect(document.activeElement).toBe(link);

    // gone on elsewhere: what has the focus keeps it
    link.focus();
    draw();
    const elsewhere = document.body.appendChild(document.createElement("button"));
    elsewhere.focus();
    act(() => root!.unmount());
    root = null;
    expect(document.activeElement).toBe(elsewhere);

    // opened at its address, by no link: nothing to give it back to
    (document.activeElement as HTMLElement).blur();
    draw();
    act(() => root!.unmount());
    root = null;
    expect(document.activeElement).toBe(document.body);
  });

  it("closes itself when it goes", () => {
    const el = dialog();
    act(() => root!.unmount());
    root = null;
    expect(calls.close).toBe(1);
    expect(el.open).toBe(false);
  });
});
