import type { Project } from "@/types";
import type { Season } from "@/lib/season/season";

export interface Illustration {
  src: string;
  width: number;
  height: number;
}

/** The character drawn for each project, from /public. */
const ILLUSTRATIONS: Partial<Record<Project["illustration"], Illustration>> = {
  witch: { src: "/witch 3.png", width: 864, height: 1184 },
  doggo: { src: "/doggo 3.png", width: 864, height: 1184 },
  skelington: { src: "/skellington1.png", width: 864, height: 1184 },
  alien: { src: "/alien1.png", width: 864, height: 1184 },
  pumpkin: { src: "/pumpkin 1.png", width: 864, height: 1184 },
  ghost: { src: "/ghost 1.png", width: 1184, height: 864 },
};

/**
 * Seasonal outfits. The characters never change (each belongs to a project);
 * a season may dress one differently. Only approved artwork is listed here,
 * as /public/seasons/<season>/<character>.webp at the same canvas size, and
 * anything not listed shows the character as drawn above (docs/seasons.md).
 */
export const OUTFITS: Partial<Record<Exclude<Season, "autumn">, Partial<Record<Project["illustration"], Illustration>>>> = {};

export function illustrationFor(project: Pick<Project, "illustration">, season: Season = "autumn"): Illustration | undefined {
  const outfit = season === "autumn" ? undefined : OUTFITS[season]?.[project.illustration];
  return outfit ?? ILLUSTRATIONS[project.illustration];
}
