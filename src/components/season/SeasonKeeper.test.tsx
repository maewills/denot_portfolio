/**
 * SeasonKeeper, mounted in the root layout: when React has drawn the page
 * again in the browser (writing the server's autumn back on <html>), it puts
 * the visitor's stored season and Festive back, before the browser paints.
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics", () => ({ EVENTS: {}, track: vi.fn() }));

import { SeasonKeeper } from "./SeasonKeeper";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = "";
});

describe("SeasonKeeper", () => {
  it("puts the visitor's season and Festive back as it mounts", () => {
    window.localStorage.setItem("denot-season", "summer");
    window.localStorage.setItem("denot-decorations", "on");
    // as React's redraw leaves <html>
    document.documentElement.setAttribute("data-season", "autumn");
    document.documentElement.setAttribute("data-deco", "off");
    const host = document.body.appendChild(document.createElement("div"));
    act(() => createRoot(host).render(<SeasonKeeper />));
    expect(document.documentElement.getAttribute("data-season")).toBe("summer");
    expect(document.documentElement.getAttribute("data-deco")).toBe("on");
    // and it adds nothing to the page
    expect(host.innerHTML).toBe("");
  });
});
