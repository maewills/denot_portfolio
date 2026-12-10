/**
 * Where the Experience Design page's words end, measured: the page is told
 * the right edge of its words' box, and told again whenever the words or
 * the page change size.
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

/** Where the boxes are: the page from `pageLeft`, the words to `wordsRight`. */
const boxes = { pageLeft: 0, wordsRight: 0 };
const rect = (left: number, right: number) => ({ left, right, x: left, y: 0, top: 0, bottom: 0, width: right - left, height: 0, toJSON() {} }) as DOMRect;

function Page() {
  const pageRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  useWordsEnd(pageRef, wordsRef);
  return (
    <div ref={pageRef} data-page="">
      <div ref={wordsRef} data-words="" />
    </div>
  );
}

let root: Root;
let host: HTMLDivElement;
const page = () => host.querySelector<HTMLElement>("[data-page]")!;
const wordsEnd = () => page().style.getPropertyValue("--words-end");

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.dataset.words !== undefined ? rect(boxes.pageLeft + 32, boxes.wordsRight) : rect(boxes.pageLeft, boxes.pageLeft + 1776);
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

const draw = () => act(() => root.render(<Page />));

describe("useWordsEnd", () => {
  it("tells the page where its words end, from the page's own left", () => {
    Object.assign(boxes, { pageLeft: 20, wordsRight: 720.4 });
    draw();
    expect(wordsEnd()).toBe("701px");
  });

  it("measures again when the words or the page change size, and stops when it goes", () => {
    Object.assign(boxes, { pageLeft: 0, wordsRight: 700 });
    draw();
    const [watch] = observers;
    expect(watch.watched).toEqual([host.querySelector("[data-words]"), page()]);
    boxes.wordsRight = 640; // a narrower screen, or other words
    act(() => watch.callback());
    expect(wordsEnd()).toBe("640px");
    act(() => root.unmount());
    expect(watch.disconnected).toBe(true);
    root = createRoot(host);
  });

  it("leaves the stylesheet's value standing when the words have no box yet", () => {
    Object.assign(boxes, { pageLeft: 0, wordsRight: 0 });
    draw();
    expect(wordsEnd()).toBe("");
  });

  it("follows the window's size where there is no ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    Object.assign(boxes, { pageLeft: 0, wordsRight: 700 });
    draw();
    expect(wordsEnd()).toBe("700px");
    boxes.wordsRight = 500;
    act(() => window.dispatchEvent(new Event("resize")));
    expect(wordsEnd()).toBe("500px");
  });
});
