import type { CSSProperties } from "react";

import { sceneRandom } from "@/lib/season/scene/cover";
import { SCENE_LAYERS, layerSrc } from "@/lib/bio-scene/parallax";

/** The pieces that drift down through the picture (up, in summer): where
 *  each starts across the screen, its size, how long one fall takes, when it
 *  starts, how far it sways and how near it is. Near pieces are larger, a
 *  little soft, and fall faster. The same every time the page is drawn. */
export const DRIFT = (() => {
  const random = sceneRandom(20261204);
  return Array.from({ length: 8 }, (_, i) => {
    const near = i % 3 === 0;
    return {
      x: Math.round(4 + ((i * 37) % 92) + random() * 6),
      size: Math.round(near ? 34 + random() * 12 : 18 + random() * 10),
      fall: Number((near ? 11 + random() * 3 : 16 + random() * 6).toFixed(2)),
      delay: Number((0.8 + i * 1.7 + random() * 1.2).toFixed(2)),
      sway: Math.round((near ? 46 : 26) + random() * 24) * (i % 2 ? -1 : 1),
      spin: Math.round(160 + random() * 260) * (i % 2 ? 1 : -1),
      near,
    };
  });
})();

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/**
 * The home page's opening landscape behind the link-in-bio page, in five
 * layers that move in parallax (docs/links.md). The frame holds the layers
 * and takes another season's grade as one; the pieces drifting down are the
 * season's own and are not regraded. Each layer is three boxes:
 * the outer one rises as the page scrolls, the middle one carries the
 * entrance and the branch's sway, the inner one holds the picture and
 * follows the pointer or the phone's tilt. Without script it is the still
 * painting, entering once; with reduced motion it is only the painting.
 */
export function BioScene() {
  return (
    <div className="bio-scene" aria-hidden="true" data-bio-scene="">
      <div className="bio-scene-frame">
        {SCENE_LAYERS.map((layer) => (
          <div key={layer.name} className="bio-layer" data-layer={layer.name} style={{ "--depth": layer.depth } as Vars}>
            <div className="bio-layer-pose">
              <div className="bio-layer-art" style={{ backgroundImage: `url("${layerSrc(layer.name)}")` }}>
                {layer.name === "back" ? <div className="bio-sun" /> : null}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="bio-drift">
        {DRIFT.map((piece, i) => (
          <i
            key={i}
            className={piece.near ? "bio-drift-piece bio-drift-near" : "bio-drift-piece"}
            style={
              {
                "--x": `${piece.x}%`,
                "--size": `${piece.size}px`,
                "--fall": `${piece.fall}s`,
                "--delay": `${piece.delay}s`,
                "--sway": `${piece.sway}px`,
                "--spin": `${piece.spin}deg`,
              } as Vars
            }
          >
            <b />
          </i>
        ))}
      </div>
      <div className="bio-vignette" />
    </div>
  );
}
