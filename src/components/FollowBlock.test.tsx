// @vitest-environment node
/**
 * "Follow @maewills": her primary profiles, each a link that says it is hers,
 * named for the social_clicked event, in the words Notion gives.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { PERSON, PROFILES } from "@/lib/site/person";

const content = vi.hoisted(() => ({ copy: {} as Record<string, string> }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => ({ copy: content.copy }) }));

import { FollowBlock } from "./FollowBlock";

const draw = async () => renderToStaticMarkup(await FollowBlock());
const links = (html: string) => [...html.matchAll(/<a ([^>]*)>(.*?)<\/a>/g)].map(([, attrs, inner]) => ({ attrs, inner }));

beforeEach(() => {
  content.copy = {};
});

describe("FollowBlock", () => {
  it("names itself with her handle, as its heading and its label", async () => {
    const heading = DEFAULT_COPY["follow.heading"].replace("{handle}", PERSON.handle);
    const html = await draw();
    expect(html).toContain(`<aside class="pg-follow" aria-label="${heading}" data-fn-reveal="">`);
    expect(html).toContain(`<p class="pg-follow-heading">${heading}</p>`);
  });

  it("links to the primary profiles only, in their order, each marked as hers and opened apart", async () => {
    const primary = PROFILES.filter((p) => p.primary);
    expect(primary.length).toBeLessThan(PROFILES.length);
    const found = links(await draw());
    expect(found).toHaveLength(primary.length);
    found.forEach(({ attrs, inner }, i) => {
      const profile = primary[i];
      expect(attrs).toBe(`href="${profile.href}" rel="me noopener" target="_blank" data-social="${profile.id}"`);
      expect(inner).toContain(`<span class="pg-follow-name">${profile.label}</span>`);
      expect(inner).toContain(`data-icon="${profile.id}"`);
      expect(inner).toContain(`${profile.handle}</span>`);
      expect(inner).toContain(`<span class="pg-follow-note">${profile.note}</span>`);
    });
  });

  it("says what Notion says, over the code's words", async () => {
    content.copy = { "follow.heading": "Find me as {handle}", "profile.social.github.label": "My code" };
    const html = await draw();
    expect(html).toContain(`<p class="pg-follow-heading">Find me as ${PERSON.handle}</p>`);
    expect(html).toContain('<span class="pg-follow-name">My code</span>');
  });
});
