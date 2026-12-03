"use client";

import { useEffect, useRef, useState } from "react";
import { drawScene } from "@/lib/season/scene";
import type { Landscape } from "@/lib/season/scenery";
import { useFestive, useSeason } from "@/lib/season/store";

/**
 * The Festive pieces of one landscape: eyes, lights, blossom or fireflies in
 * its trees. It fills its parent, which must be the box the illustration
 * covers, and re-lays itself out when that box changes size.
 *
 * `fixed` is for a landscape drawn with background-attachment: fixed (the
 * "How we work" band on desktop): the pieces are then laid out against the
 * viewport, like the picture, and clipped to the band.
 */
export function Decorations({ land, id, fixed = false }: { land: Landscape; id: string; fixed?: boolean }) {
  const season = useSeason();
  const festive = useFestive();
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<[number, number]>([0, 0]);

  useEffect(() => {
    const el = ref.current;
    if (!festive || !el) return;
    const measure = () => setBox([el.clientWidth, el.clientHeight]);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [festive]);

  if (!festive) return null;
  return (
    <div className={`season-scene${fixed ? " season-scene-fixed" : ""}`} data-scene={season} aria-hidden="true">
      <div ref={ref} className="season-scene-box" dangerouslySetInnerHTML={{ __html: drawScene(season, land, id, box[0], box[1]) }} />
    </div>
  );
}
