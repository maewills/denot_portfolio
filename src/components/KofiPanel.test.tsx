/**
 * Ko-fi's own panel on the Sponsor page: nothing from Ko-fi until the
 * visitor presses for it, then the panel, focused, and the press counted.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const track = vi.fn();
vi.mock("@/lib/analytics", () => ({ EVENTS: { supportClicked: "support_clicked" }, track: (...args: unknown[]) => track(...args) }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { KofiPanel } from "./KofiPanel";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SRC = "https://ko-fi.com/maewills/?hidefeed=true&widget=true&embed=true&preview=true";
const LABELS = {
  open: DEFAULT_COPY["support.ui.kofi.open"],
  note: DEFAULT_COPY["support.ui.kofi.note"],
  title: DEFAULT_COPY["support.ui.kofi.title"],
};

let root: Root | null = null;

function render(): HTMLElement {
  const frame = document.createElement("main");
  frame.setAttribute("data-track-location", "support");
  const host = frame.appendChild(document.createElement("div"));
  document.body.appendChild(frame);
  root = createRoot(host);
  act(() => root!.render(<KofiPanel src={SRC} labels={LABELS} />));
  return host;
}

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  track.mockClear();
});

describe("Ko-fi's panel", () => {
  it("loads nothing until asked: a button and a line saying what it will load", () => {
    const host = render();
    expect(host.querySelector("iframe")).toBeNull();
    const button = host.querySelector("button")!;
    expect(button.textContent).toBe(LABELS.open);
    expect(button.querySelector("svg")).not.toBeNull();
    expect(host.querySelector(".pg-kofi-note")!.textContent).toBe(LABELS.note);
    expect(host.innerHTML).not.toContain("ko-fi.com");
    expect(track).not.toHaveBeenCalled();
  });

  it("opens in the button's place, takes the keyboard's focus, and counts the press", () => {
    const host = render();
    act(() => host.querySelector("button")!.click());
    const frame = host.querySelector("iframe")!;
    expect(frame.getAttribute("src")).toBe(SRC);
    expect(frame.getAttribute("title")).toBe(LABELS.title);
    expect(frame.getAttribute("allow")).toBe("payment");
    expect(document.activeElement).toBe(frame);
    expect(host.querySelector("button")).toBeNull();
    expect(track).toHaveBeenCalledWith("support_clicked", { method: "kofi-panel", location: "support" });
  });
});
