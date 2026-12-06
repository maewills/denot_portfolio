import { describe, expect, it } from "vitest";

import { projects } from "@/lib/site/projects";
import { projectCopyDefaults, projectKey, projectPrefix } from "./projects";

describe("projectKey", () => {
  it("spells a project's slot under its prefix", () => {
    expect(projectPrefix("starboard")).toBe("book.project.starboard");
    expect(projectKey("starboard", "name")).toBe("book.project.starboard.name");
    expect(projectKey("starboard", "decision.2")).toBe("book.project.starboard.decision.2");
    expect(projectKey("starboard", "shot.phone")).toBe("book.project.starboard.shot.phone");
  });

  it("names every slot the defaults write, for every project", () => {
    const field = /^(name|tagline|hook|description|year|role|problem|approach|proof\.figure|proof\.caption|next|shotCaption|url|site|(decision|outcome|note|stack)\.\d+|shot\.(desktop|phone))$/;
    for (const key of Object.keys(projectCopyDefaults())) {
      const project = projects.find((p) => key.startsWith(`${projectPrefix(p.id)}.`));
      expect(project, key).toBeDefined();
      expect(key.slice(projectPrefix(project!.id).length + 1)).toMatch(field);
    }
  });
});
