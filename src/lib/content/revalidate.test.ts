// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const cache = vi.hoisted(() => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => cache);
vi.mock("@/lib/content/store", () => ({
  SITE_TAG: "notion",
  BODIES_TAG: "field-notes-bodies",
  noteTag: (id: string) => `field-note:${id.replace(/-/g, "")}`,
}));

import { refreshSite } from "./revalidate";

beforeEach(() => {
  cache.revalidateTag.mockReset();
  cache.revalidatePath.mockReset();
});

describe("refreshSite", () => {
  it("with nothing named, expires the rows and redraws every page, the sitemap included", () => {
    refreshSite();
    expect(cache.revalidateTag.mock.calls).toEqual([["notion", { expire: 0 }]]);
    expect(cache.revalidatePath.mock.calls).toEqual([["/", "layout"], ["/sitemap.xml"]]);
  });

  it("with a note, also expires that note's body", () => {
    refreshSite({ noteId: "abcd-1234" });
    expect(cache.revalidateTag.mock.calls).toEqual([
      ["notion", { expire: 0 }],
      ["field-note:abcd1234", { expire: 0 }],
    ]);
  });

  it("with allBodies, expires every body", () => {
    refreshSite({ allBodies: true });
    expect(cache.revalidateTag.mock.calls).toEqual([
      ["notion", { expire: 0 }],
      ["field-notes-bodies", { expire: 0 }],
    ]);
  });

  it("expires immediately, never stale-while-revalidate", () => {
    refreshSite({ noteId: "n", allBodies: true });
    expect(cache.revalidateTag).toHaveBeenCalledTimes(3);
    for (const [, profile] of cache.revalidateTag.mock.calls) expect(profile).toEqual({ expire: 0 });
    expect(cache.revalidatePath).toHaveBeenCalledTimes(2);
  });
});
