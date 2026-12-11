/**
 * SeasonKeeper, mounted in the root layout: when React has drawn the page
 * again in the browser (writing the server's autumn back on <html>), it puts
 * the visitor's season and Festive back, before the browser paints. And it
 * keeps a preview's visit: the time its tab is away, and its end.
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics", () => ({ EVENTS: {}, track: vi.fn() }));

import { SeasonKeeper } from "./SeasonKeeper";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 10, 12));
  vi.spyOn(Intl, "DateTimeFormat").mockReturnValue({ resolvedOptions: () => ({ timeZone: "Europe/London" }) } as Intl.DateTimeFormat);
});

afterEach(() => {
  vi.useRealTimers();
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.body.innerHTML = "";
});

const shown = () => document.documentElement.getAttribute("data-season");

function mount() {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  act(() => root.render(<SeasonKeeper />));
  return { host, unmount: () => act(() => root.unmount()) };
}

describe("SeasonKeeper", () => {
  it("puts the visitor's season and Festive back as it mounts", () => {
    window.localStorage.setItem("denot-season", "follow");
    window.sessionStorage.setItem("denot-season-preview", "summer");
    window.localStorage.setItem("denot-decorations", "on");
    // as React's redraw leaves <html>
    document.documentElement.setAttribute("data-season", "autumn");
    document.documentElement.setAttribute("data-deco", "off");
    const { host, unmount } = mount();
    expect(shown()).toBe("summer");
    expect(document.documentElement.getAttribute("data-deco")).toBe("on");
    // and it adds nothing to the page
    expect(host.innerHTML).toBe("");
    unmount();
  });

  it("moves a page left open on to the new season when the visitor comes back to it", () => {
    // the seasons on, the page loaded on February's last evening
    window.localStorage.setItem("denot-season", "follow");
    vi.setSystemTime(new Date(2027, 1, 28, 22));
    document.documentElement.setAttribute("data-season", "winter");
    const { unmount } = mount();
    expect(shown()).toBe("winter");
    // the tab put away overnight, and back on 1 March
    vi.setSystemTime(new Date(2027, 2, 1, 9));
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(shown()).toBe("spring");
    unmount();
  });

  it("moves a page brought back from the back/forward cache on too", () => {
    window.localStorage.setItem("denot-season", "follow");
    vi.setSystemTime(new Date(2027, 1, 28, 22));
    document.documentElement.setAttribute("data-season", "winter");
    const { unmount } = mount();
    vi.setSystemTime(new Date(2027, 2, 1, 9));
    act(() => void window.dispatchEvent(new Event("pageshow")));
    expect(shown()).toBe("spring");
    unmount();
    // gone with the page: it listens no more
    vi.setSystemTime(new Date(2027, 5, 1, 9));
    act(() => void window.dispatchEvent(new Event("pageshow")));
    expect(shown()).toBe("spring");
  });

  it("only notes the time while the page is hidden", () => {
    window.localStorage.setItem("denot-season", "follow");
    vi.setSystemTime(new Date(2027, 1, 28, 22));
    document.documentElement.setAttribute("data-season", "winter");
    const { unmount } = mount();
    vi.setSystemTime(new Date(2027, 2, 1, 9));
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(shown()).toBe("winter");
    hidden.mockRestore();
    unmount();
  });
});

describe("a preview's visit", () => {
  const away = () => window.sessionStorage.getItem("denot-season-preview-away");
  const hide = () => {
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    return hidden;
  };
  const show = (hidden: { mockRestore: () => void }) => {
    hidden.mockRestore();
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
  };
  /** Previewing summer in December, the seasons on, on screen. */
  const previewing = () => {
    window.localStorage.setItem("denot-season", "follow");
    window.sessionStorage.setItem("denot-season-preview", "summer");
    document.documentElement.setAttribute("data-season", "summer");
  };

  it("notes when the tab is put away, and forgets it as the visitor comes back", () => {
    previewing();
    const { unmount } = mount();
    expect(away()).toBeNull();
    const hidden = hide();
    expect(away()).toBe(String(new Date(2026, 11, 10, 12).getTime()));
    vi.setSystemTime(new Date(2026, 11, 10, 12, 20));
    show(hidden);
    expect(away()).toBeNull();
    expect(shown()).toBe("summer");
    unmount();
  });

  it("goes on however long the page stays on screen", () => {
    previewing();
    const { unmount } = mount();
    vi.setSystemTime(new Date(2026, 11, 10, 18));
    act(() => void window.dispatchEvent(new Event("pageshow")));
    expect(shown()).toBe("summer");
    unmount();
  });

  it("ends after more than 30 minutes away: the page moves to the season outside", () => {
    previewing();
    const { unmount } = mount();
    const hidden = hide();
    vi.setSystemTime(new Date(2026, 11, 10, 12, 31));
    show(hidden);
    expect(shown()).toBe("winter");
    expect(window.sessionStorage.getItem("denot-season-preview")).toBeNull();
    unmount();
  });

  it("notes the time as the page is left: a reload, another page, the tab closed", () => {
    previewing();
    const { unmount } = mount();
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(away()).toBe(String(new Date(2026, 11, 10, 12).getTime()));
    unmount();
  });

  it("on a page that starts again, picks up where the last one left off", () => {
    // the page before was left a moment ago, with its preview
    previewing();
    window.sessionStorage.setItem("denot-season-preview-away", String(new Date(2026, 11, 10, 11, 59, 59).getTime()));
    const { unmount } = mount();
    expect(away()).toBeNull();
    expect(shown()).toBe("summer");
    unmount();
  });

  it("is over on a page loaded long after its tab was put away", () => {
    previewing();
    window.sessionStorage.setItem("denot-season-preview-away", String(new Date(2026, 11, 10, 9).getTime()));
    const { unmount } = mount();
    expect(shown()).toBe("winter");
    expect(window.sessionStorage.getItem("denot-season-preview")).toBeNull();
    unmount();
  });
});
