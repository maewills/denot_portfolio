/**
 * SeasonKeeper, mounted in the root layout: when React has drawn the page
 * again in the browser (writing the server's autumn back on <html>), it puts
 * the visitor's stored season and Festive back, before the browser paints.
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
    window.localStorage.setItem("denot-season", "summer");
    window.localStorage.setItem("denot-season-month", "2026-12");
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
    // winter, chosen in February, the page loaded on its last evening
    window.localStorage.setItem("denot-season", "winter");
    window.localStorage.setItem("denot-season-month", "2027-02");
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
    window.localStorage.setItem("denot-season", "winter");
    window.localStorage.setItem("denot-season-month", "2027-02");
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

  it("does nothing while the page is hidden", () => {
    window.localStorage.setItem("denot-season", "winter");
    window.localStorage.setItem("denot-season-month", "2027-02");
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
