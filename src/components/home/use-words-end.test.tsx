/**
 * Where the Experience Design page's words end, measured: the page is told
 * the right edge of its words' box and the section how tall they are, and
 * both are told again whenever the words or the page change size.
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useWordsEnd } from "./use-words-end";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** A ResizeObserver whose callback a test calls, and what it watches. */
const observers: { callback: () => void; watched: Element[]; disconnected: boolean }[] = [];
class FakeResizeObserver {
  entry: (typeof observers)[number];
  constructor(callback: () => void) {
    this.entry = { callback, watched: [], disconnected: false };
    observers.push(this.entry);
  }
  observe(el: Element) {
    this.entry.watched.push(el);
  }
  disconnect() {
    this.entry.disconnected = true;
  }
}

/** Where the boxes are: the page from `pageLeft`, the words to `wordsRight`, `wordsHeight` tall. */
const boxes = { pageLeft: 0, wordsRight: 0, wordsHeight: 0 };
const rect = (left: number, right: number, height = 0) =>
  ({ left, right, x: left, y: 0, top: 0, bottom: height, width: right - left, height, toJSON() {} }) as DOMRect;

function Page({ withSection = true }: { withSection?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  useWordsEnd(pageRef, wordsRef, withSection ? sectionRef : undefined);
  return (
    <section ref={sectionRef}>
      <div ref={pageRef} data-page="">
        <div ref={wordsRef} data-words="" />
      </div>
    </section>
  );
}

let root: Root;
let host: HTMLDivElement;
const page = () => host.querySelector<HTMLElement>("[data-page]")!;
const wordsEnd = () => page().style.getPropertyValue("--words-end");
const wordsHeight = () => host.querySelector("section")!.style.getPropertyValue("--words-height");

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.dataset.words !== undefined ? rect(boxes.pageLeft + 32, boxes.wordsRight, boxes.wordsHeight) : rect(boxes.pageLeft, boxes.pageLeft + 1776, 720);
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const draw = (withSection = true) => act(() => root.render(<Page withSection={withSection} />));

describe("useWordsEnd", () => {
  it("tells the page where its words end, from the page's own left", () => {
    Object.assign(boxes, { pageLeft: 20, wordsRight: 720.4 });
    draw();
    expect(wordsEnd()).toBe("701px");
  });

  it("tells the section how tall its words are, so the panel can hold them clear of the ground", () => {
    Object.assign(boxes, { pageLeft: 0, wordsRight: 700, wordsHeight: 582.3 });
    draw();
    expect(wordsHeight()).toBe("583px");
    // and nothing on the page itself, whose own height follows the panel's
    expect(page().style.getPropertyValue("--words-height")).toBe("");
  });

  it("tells no section anything when it is given none", () => {
    Object.assign(boxes, { pageLeft: 0, wordsRight: 700, wordsHeight: 582 });
    draw(false);
    expect(wordsEnd()).toBe("700px");
    expect(wordsHeight()).toBe("");
  });

  it("measures again when the words or the page change size, and stops when it goes", () => {
    Object.assign(boxes, { pageLeft: 0, wordsRight: 700, wordsHeight: 583 });
    draw();
    const [watch] = observers;
    expect(watch.watched).toEqual([host.querySelector("[data-words]"), page()]);
    Object.assign(boxes, { wordsRight: 640, wordsHeight: 650 }); // a narrower screen, or other words
    act(() => watch.callback());
    expect(wordsEnd()).toBe("640px");
    expect(wordsHeight()).toBe("650px");
    act(() => root.unmount());
    expect(watch.disconnected).toBe(true);
    root = createRoot(host);
  });

  it("leaves the stylesheet's values standing when the words have no box yet", () => {
    Object.assign(boxes, { pageLeft: 0, wordsRight: 0, wordsHeight: 0 });
    draw();
    expect(wordsEnd()).toBe("");
    expect(wordsHeight()).toBe("");
  });

  it("follows the window's size where there is no ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    Object.assign(boxes, { pageLeft: 0, wordsRight: 700, wordsHeight: 583 });
    draw();
    expect(wordsEnd()).toBe("700px");
    Object.assign(boxes, { wordsRight: 500, wordsHeight: 700 });
    act(() => window.dispatchEvent(new Event("resize")));
    expect(wordsEnd()).toBe("500px");
    expect(wordsHeight()).toBe("700px");
  });
});
