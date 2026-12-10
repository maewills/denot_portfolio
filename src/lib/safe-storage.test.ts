/**
 * Storage read and written safely (safe-storage.ts): as storage is where it
 * works, and held in memory for the page view where it is blocked.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { forgetHeldForTests, local, session } from "./safe-storage";

afterEach(() => {
  vi.restoreAllMocks();
  forgetHeldForTests();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

const blocked = () => {
  for (const method of ["getItem", "setItem", "removeItem", "key"] as const) {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
  }
};

describe.each([
  ["localStorage", local],
  ["sessionStorage", session],
] as const)("%s", (name, store) => {
  const area = () => window[name];
  it("keeps, reads, lists and removes a value in its own area", () => {
    expect(store.get("k")).toBeNull();
    store.set("k", "v");
    expect(area().getItem("k")).toBe("v");
    expect(store.get("k")).toBe("v");
    expect(store.keys()).toEqual(["k"]);
    store.remove("k");
    expect(store.get("k")).toBeNull();
    expect(store.keys()).toEqual([]);
  });

  it("finds nothing and throws nothing where storage is blocked", () => {
    area().setItem("k", "v");
    blocked();
    expect(store.get("k")).toBeNull();
    expect(store.keys()).toEqual([]);
    expect(() => store.remove("k")).not.toThrow();
  });

  it("holds a write the browser refuses for this page view: it reads back, lists and removes", () => {
    blocked();
    expect(() => store.set("k", "w")).not.toThrow();
    expect(store.get("k")).toBe("w");
    expect(store.keys()).toEqual(["k"]);
    store.remove("k");
    expect(store.get("k")).toBeNull();
    expect(store.keys()).toEqual([]);
  });

  it("holds a write refused as storage is full over the older value kept", () => {
    store.set("k", "old");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    store.set("k", "new");
    expect(store.get("k")).toBe("new");
    expect(store.keys()).toEqual(["k"]);
    vi.restoreAllMocks();
    // once a write goes through again, storage is the truth
    store.set("k", "kept");
    expect(store.get("k")).toBe("kept");
    expect(area().getItem("k")).toBe("kept");
  });

  it("holds nothing past the page view", () => {
    blocked();
    store.set("k", "w");
    forgetHeldForTests();
    expect(store.get("k")).toBeNull();
  });

  it("finds nothing where the browser has no storage at all", () => {
    vi.spyOn(window, name, "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(store.get("k")).toBeNull();
    expect(store.keys()).toEqual([]);
  });
});
