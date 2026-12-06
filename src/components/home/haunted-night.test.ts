/**
 * The night over the hero (haunted-night.ts), with three.js stood in for:
 * stopping it gives back every geometry and material it made, the orbs' own
 * materials among them, and the renderer, and stops listening.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const made = vi.hoisted(() => ({ disposable: [] as { kind: string; dispose: ReturnType<typeof import("vitest").vi.fn> }[] }));

vi.mock("three", () => {
  const position = () => ({ x: 0, y: 0, z: 0, set() {} });
  class Disposable {
    dispose = vi.fn();
    constructor(kind: string) {
      made.disposable.push({ kind, dispose: this.dispose });
    }
  }
  class Material extends Disposable {
    opacity = 1;
    constructor(kind: string) {
      super(kind);
    }
  }
  class BufferGeometry extends Disposable {
    constructor() {
      super("BufferGeometry");
    }
    setAttribute() {}
  }
  class SphereGeometry extends Disposable {
    constructor() {
      super("SphereGeometry");
    }
  }
  class PointsMaterial extends Material {
    constructor() {
      super("PointsMaterial");
    }
  }
  class MeshBasicMaterial extends Material {
    constructor() {
      super("MeshBasicMaterial");
    }
  }
  class WebGLRenderer extends Disposable {
    constructor() {
      super("WebGLRenderer");
    }
    setPixelRatio() {}
    setSize() {}
    setClearColor() {}
    render() {}
  }
  class Object3D {
    position = position();
    rotation = { z: 0 };
    constructor(
      public geometry?: unknown,
      public material?: unknown,
    ) {}
  }
  class Scene extends Object3D {
    add() {}
  }
  class PerspectiveCamera extends Object3D {
    aspect = 1;
    updateProjectionMatrix() {}
    lookAt() {}
  }
  class Clock {
    getElapsedTime() {
      return 0;
    }
  }
  return {
    BufferAttribute: class {},
    BufferGeometry,
    Clock,
    Mesh: Object3D,
    MeshBasicMaterial,
    PerspectiveCamera,
    Points: Object3D,
    PointsMaterial,
    Scene,
    SphereGeometry,
    WebGLRenderer,
  };
});

import { startNight } from "./haunted-night";

beforeEach(() => {
  made.disposable = [];
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("startNight", () => {
  it.each([
    ["a desktop", false, 12],
    ["a phone", true, 5],
  ])("on %s, gives back everything it made once stopped, each orb's own material too", (_, isMobile, orbs) => {
    const stop = startNight(document.createElement("canvas"), isMobile)!;
    const kinds = made.disposable.map(({ kind }) => kind);
    expect(kinds.filter((kind) => kind === "MeshBasicMaterial")).toHaveLength(orbs);
    expect(kinds.filter((kind) => kind === "PointsMaterial")).toHaveLength(2);
    expect(made.disposable.every(({ dispose }) => dispose.mock.calls.length === 0)).toBe(true);
    stop();
    const kept = made.disposable.filter(({ dispose }) => dispose.mock.calls.length !== 1).map(({ kind }) => kind);
    expect(kept).toEqual([]);
    expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
  });

  it("stops listening to the mouse and the window's size once stopped", () => {
    const removed = vi.spyOn(window, "removeEventListener");
    startNight(document.createElement("canvas"), false)!();
    expect(removed.mock.calls.map(([type]) => type).sort()).toEqual(["mousemove", "resize"]);
  });
});
