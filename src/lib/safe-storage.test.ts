/**
 * Storage read and written safely (safe-storage.ts): as storage is where it
 * works, and quietly nothing where it is blocked.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { local, session } from "./safe-storage";

afterEach(() => {
  vi.restoreAllMocks();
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
    expect(() => store.set("k", "w")).not.toThrow();
    expect(() => store.remove("k")).not.toThrow();
    expect(store.keys()).toEqual([]);
  });

  it("finds nothing where the browser has no storage at all", () => {
    vi.spyOn(window, name, "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(store.get("k")).toBeNull();
    expect(store.keys()).toEqual([]);
  });
});
