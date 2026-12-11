/**
 * @vitest-environment jsdom
 *
 * An entrance that plays once as its element is reached (use-seen.ts): the
 * footer's marks and the home page's "Denot builds" list.
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { useSeen } from "./use-seen";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Watch = { fire: (isIntersecting: boolean) => void; options?: IntersectionObserverInit; disconnect: Mock<() => void>; observed: Element[] };
let watches: Watch[] = [];
let reduced = false;

function List({ share }: { share?: number }) {
  const list = useRef<HTMLUListElement>(null);
  useSeen(list, share);
  return <ul ref={list} id="list" />;
}

let container: HTMLDivElement;
let root: Root;
const list = () => container.querySelector<HTMLElement>("#list")!;
const mount = (share?: number) => act(() => root.render(<List share={share} />));

beforeEach(() => {
  watches = [];
  reduced = false;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      watch: Watch;
      constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void, options?: IntersectionObserverInit) {
        this.watch = { fire: (isIntersecting) => callback([{ isIntersecting }]), options, disconnect: vi.fn(), observed: [] };
        watches.push(this.watch);
      }
      observe(el: Element) {
        this.watch.observed.push(el);
      }
      disconnect() {
        this.watch.disconnect();
      }
    },
  );
  window.matchMedia = ((query: string) => ({ matches: reduced && query.includes("reduce") })) as unknown as typeof window.matchMedia;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("useSeen", () => {
  it("waits from the moment script runs, watching the element for the share asked for", () => {
    mount(0.6);
    expect(list().dataset.seen).toBe("wait");
    expect(watches).toHaveLength(1);
    expect(watches[0].observed).toEqual([list()]);
    expect(watches[0].options?.threshold).toBe(0.6);
  });

  it("comes in once reached, for good, and stops watching", () => {
    mount();
    act(() => watches[0].fire(false));
    expect(list().dataset.seen).toBe("wait");
    act(() => watches[0].fire(true));
    expect(list().dataset.seen).toBe("in");
    expect(watches[0].disconnect).toHaveBeenCalled();
  });

  it("with reduced motion sets nothing: the element is on show as drawn", () => {
    reduced = true;
    mount();
    expect(list().dataset.seen).toBeUndefined();
    expect(watches).toHaveLength(0);
  });

  it("with no IntersectionObserver sets nothing", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    mount();
    expect(list().dataset.seen).toBeUndefined();
  });

  it("leaves the element as drawn when it is taken away", () => {
    mount();
    const el = list();
    act(() => root.render(null));
    expect(el.dataset.seen).toBeUndefined();
    expect(watches[0].disconnect).toHaveBeenCalled();
  });
});
