"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { isMobileWidth } from "@/lib/hooks/use-is-mobile";

const COARSE_POINTER = "(pointer: coarse)";

function subscribeToPointer(onChange: () => void) {
  const query = window.matchMedia(COARSE_POINTER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The night over the hero: stars, mist and drifting lights on a WebGL
 *  canvas (haunted-night.ts), where the browser has WebGL. */
export function HauntedScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Samsung Galaxy displays can show a black overlay with mix-blend-mode: screen on WebGL,
  // so touch devices use normal blend mode. The server can't tell, so it draws "screen".
  const isTouch = useSyncExternalStore(
    subscribeToPointer,
    () => window.matchMedia(COARSE_POINTER).matches,
    () => false,
  );
  const blendMode = isTouch ? "normal" : "screen";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Samsung and low-end Android may have no WebGL.
    const isWebGLAvailable = (() => {
      try {
        const testCanvas = document.createElement("canvas");
        return !!(
          window.WebGLRenderingContext &&
          (testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl"))
        );
      } catch {
        return false;
      }
    })();

    if (!isWebGLAvailable) return; // Silently skip: CSS backgrounds handle the look

    // three.js comes only now, with WebGL known to be there, and not in the
    // page's first download (haunted-night.ts).
    let stop: (() => void) | undefined;
    let gone = false;
    import("./haunted-night").then(
      ({ startNight }) => {
        if (!gone) stop = startNight(canvas, isMobileWidth());
      },
      () => {}, // not loaded: the CSS backgrounds carry the look, as without WebGL
    );
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{
        opacity: blendMode === "normal" ? 0.35 : 0.55, // Slightly less opacity on touch (no screen blend boost)
        mixBlendMode: blendMode,
        zIndex: 3,
      }}
    />
  );
}
