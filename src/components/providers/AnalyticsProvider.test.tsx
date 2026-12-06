/**
 * The provider starts analytics, then watches for reloads, listens for
 * conversion clicks and consent changed in other tabs, and lets all of it
 * go when the page does.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => [] as string[]);
const spies = vi.hoisted(() => ({
  trackLinkClick: vi.fn(),
  syncConsentFromStorage: vi.fn(),
  stopWatching: vi.fn(),
}));
vi.mock("@/lib/analytics", () => ({
  startAnalytics: () => calls.push("start"),
  trackLinkClick: (event: MouseEvent) => spies.trackLinkClick(event),
  syncConsentFromStorage: (event: StorageEvent) => spies.syncConsentFromStorage(event),
}));
vi.mock("@/lib/analytics/reloads", () => ({
  watchReloads: () => {
    calls.push("watch");
    return () => spies.stopWatching();
  },
}));

import { AnalyticsProvider } from "./AnalyticsProvider";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  calls.length = 0;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root.render(<AnalyticsProvider />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("AnalyticsProvider", () => {
  it("draws nothing, starts analytics, and only then watches for a reload", () => {
    expect(host.innerHTML).toBe("");
    expect(calls).toEqual(["start", "watch"]);
  });

  it("sees a click before the page's own handlers can stop it", () => {
    const link = host.appendChild(document.createElement("a"));
    link.addEventListener("click", (event) => event.stopPropagation());
    link.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(spies.trackLinkClick).toHaveBeenCalledTimes(1);
    expect(spies.trackLinkClick.mock.calls[0][0]).toBeInstanceOf(MouseEvent);
  });

  it("applies consent changed in another tab", () => {
    const event = new StorageEvent("storage", { key: "analytics-consent", newValue: "true" });
    window.dispatchEvent(event);
    expect(spies.syncConsentFromStorage).toHaveBeenCalledWith(event);
  });

  it("stops watching and listening once it is gone", () => {
    act(() => root.unmount());
    expect(spies.stopWatching).toHaveBeenCalledTimes(1);
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    window.dispatchEvent(new StorageEvent("storage", { key: "analytics-consent" }));
    expect(spies.trackLinkClick).not.toHaveBeenCalled();
    expect(spies.syncConsentFromStorage).not.toHaveBeenCalled();
    root = createRoot(host);
  });
});
