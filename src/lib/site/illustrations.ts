import type { Project } from "@/lib/site/project-types";
import type { Season } from "@/lib/season/season";

export interface Illustration {
  src: string;
  width: number;
  height: number;
}

/**
 * The character drawn for each project, from /public. The same in every
 * season. Those in /storybook are fitted to the book's canvas by
 * scripts/storybook-art.py from the originals in art/storybook/.
 */
const ILLUSTRATIONS: Record<Project["illustration"], Illustration> = {
  witch: { src: "/drawings/witch.png", width: 864, height: 1184 },
  doggo: { src: "/drawings/dog.png", width: 864, height: 1184 },
  skelington: { src: "/drawings/skeleton.png", width: 864, height: 1184 },
  alien: { src: "/drawings/alien.png", width: 864, height: 1184 },
  pumpkin: { src: "/drawings/pumpkin-1.png", width: 864, height: 1184 },
  ghost: { src: "/storybook/ghost.webp", width: 864, height: 1184 },
  diver: { src: "/storybook/diver.webp", width: 864, height: 1184 },
  owl: { src: "/storybook/owl.webp", width: 864, height: 1184 },
  squirrel: { src: "/storybook/squirrel.webp", width: 864, height: 1184 },
  car: { src: "/storybook/car.webp", width: 1184, height: 547 },
};

/**
 * Seasonal outfits. The characters never change (each belongs to a project);
 * a season may dress one differently. Only approved artwork is listed here,
 * as /public/seasons/<season>/<character>.webp at the same canvas size, and
 * anything not listed shows the character as drawn above (docs/seasons.md).
 */
export const OUTFITS: Partial<Record<Exclude<Season, "autumn">, Partial<Record<Project["illustration"], Illustration>>>> = {};

export function illustrationFor(project: Pick<Project, "illustration">, season: Season = "autumn"): Illustration {
  const outfit = season === "autumn" ? undefined : OUTFITS[season]?.[project.illustration];
  return outfit ?? ILLUSTRATIONS[project.illustration];
}
