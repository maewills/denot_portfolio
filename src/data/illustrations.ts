import type { Project } from "@/types";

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

export function illustrationFor(project: Pick<Project, "illustration">): Illustration | undefined {
  return ILLUSTRATIONS[project.illustration];
}
