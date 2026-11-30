// @vitest-environment node
/**
 * The metadata, built from slots, is what the code said before the words
 * moved to Notion: each expected value below is copied from the layout and
 * pages as they were written.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MediaRef } from "@/lib/notion/types";
import { mergeMetadata, ownXCard, pageMetadata, pagePicture, sharePicture, siteMetadata, structuredData, workMetadata } from "./metadata";

const NONE = { copy: {}, pictures: {} };

const picture = (id: string, name = "share.png"): MediaRef => ({ owner: "page", id, field: "prop", prop: "Image", index: 0, v: "2026-11-30T10:00:00.000Z", name });

beforeEach(() => vi.stubEnv("MEDIA_SIGNING_KEY", "metadata-test"));
afterEach(() => vi.unstubAllEnvs());

describe("the site's metadata", () => {
  it("is exactly what layout.tsx wrote, with no Notion", () => {
    const meta = siteMetadata(NONE);
    expect(meta.metadataBase?.toString()).toBe("https://denot.app/");
    expect({ ...meta, metadataBase: undefined }).toEqual({
      metadataBase: undefined,
      title: "Denot; AppCraft for the Strange",
      description: "Designing and building carefully considered apps, websites, and digital worlds. Where craft, atmosphere, and engineering meet.",
      alternates: { canonical: "/" },
      icons: { icon: "/favicon.ico", shortcut: "/favicon.ico", apple: "/favicon.ico" },
      keywords: [
        "digital design",
        "app development",
        "web development",
        "product design",
        "brand creation",
        "digital experiences",
        "craft",
        "atmosphere",
        "engineering",
        "Megan Williams",
        "Mae Wills",
        "Megan Williams designer London",
        "Starboard Manifest",
        "Denot",
      ],
      authors: [{ name: "Megan Williams", url: "https://www.linkedin.com/in/maewills/" }, { name: "Denot" }],
      creator: "Megan Williams",
      publisher: "Denot",
      formatDetection: { email: false, address: false, telephone: false },
      openGraph: {
        title: "Denot — Making. Marking. Meaning.",
        description: "We design and build carefully considered apps, websites, and digital worlds.",
        type: "website",
        siteName: "Denot",
        locale: "en_US",
      },
      twitter: {
        card: "summary_large_image",
        title: "Denot — Making. Marking. Meaning.",
        description: "We design and build carefully considered apps, websites, and digital worlds.",
        creator: "@denot",
      },
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
      },
    });
  });

  it("takes Notion's words, keywords as a comma-separated list", () => {
    const meta = siteMetadata({ copy: { "meta.site.title": "Denot, from Notion", "meta.site.keywords": "moons, ghosts ,, apps " }, pictures: {} });
    expect(meta.title).toBe("Denot, from Notion");
    expect(meta.keywords).toEqual(["moons", "ghosts", "apps"]);
  });

  it("shares the site's picture from Notion, at its full address, with its row's words as alt text", () => {
    const meta = siteMetadata({ copy: { "meta.site.image": "A crescent over Denot" }, pictures: { "meta.site.image": picture("1046f6cc-b2c1-826d-8f66-01b419bf949b") } });
    const og = meta.openGraph as { images: { url: string; alt: string }[] };
    expect(og.images).toEqual([{ url: expect.stringMatching(/^https:\/\/denot\.app\/media\/[^/]+\/share\.png$/), alt: "A crescent over Denot" }]);
    expect((meta.twitter as { images: unknown }).images).toEqual(og.images);
  });
});

describe("a page's metadata", () => {
  it("is the old privacy and terms titles and descriptions, with each page's own canonical", () => {
    expect(pageMetadata(NONE, "privacy", "/privacy")).toEqual({
      title: "Privacy Policy - Denot",
      description: "Privacy policy for Denot website and services.",
      alternates: { canonical: "/privacy" },
    });
    expect(pageMetadata(NONE, "terms", "/terms")).toEqual({
      title: "Terms of Service - Denot",
      description: "Terms of service for Denot website and services.",
      alternates: { canonical: "/terms" },
    });
  });

  it("leaves the home page's title and share card to the site's", () => {
    expect(pageMetadata(NONE, "home", "/")).toEqual({ alternates: { canonical: "/" } });
  });

  it("repeats the site's share card with a page's own picture", () => {
    const meta = pageMetadata({ copy: {}, pictures: { "meta.privacy.image": picture("p") } }, "privacy", "/privacy");
    expect(meta.openGraph).toMatchObject({ title: "Denot — Making. Marking. Meaning.", siteName: "Denot", images: [{ url: expect.stringContaining("https://denot.app/media/") }] });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", creator: "@denot" });
  });

  it("is the merge game's own, as /merge wrote it", () => {
    expect(mergeMetadata(NONE)).toEqual({
      title: "Merge Me:gan — A Playable CV",
      description: "A Merge Dragons–style portfolio game: hatch dragon lines, heal a fogged career map, and uncover Megan Williams' story one merge at a time.",
      alternates: { canonical: "/merge" },
      keywords: ["Megan Williams", "Mae Wills", "playable CV", "interactive resume", "merge game", "Starboard Manifest", "Denot"],
      openGraph: {
        title: "Merge Me:gan — A Playable CV",
        description: "Merge your way through Megan Williams' career story — eggs, dragons, and a map that heals as you play.",
        type: "website",
      },
    });
  });

  it("shares the merge game's own picture, else the site's", () => {
    const site = picture("site", "site.png");
    const own = picture("merge", "merge.png");
    const images = (pictures: Record<string, MediaRef>) => (mergeMetadata({ copy: {}, pictures }).openGraph as { images?: { url: string }[] }).images?.map((i) => i.url.split("/").pop());
    expect(images({ "meta.site.image": site })).toEqual(["site.png"]);
    expect(images({ "meta.site.image": site, "meta.merge.image": own })).toEqual(["merge.png"]);
  });

  it("shares the merge game's own picture on X too, so X never keeps the site's", () => {
    const site = picture("site", "site.png");
    const own = picture("merge", "merge.png");
    // the site's picture alone: the X card is the layout's, which already carries it
    expect(mergeMetadata({ copy: {}, pictures: { "meta.site.image": site } })).not.toHaveProperty("twitter");
    const meta = mergeMetadata({ copy: {}, pictures: { "meta.site.image": site, "meta.merge.image": own } });
    expect(meta.twitter).toEqual({
      card: "summary_large_image",
      title: "Merge Me:gan — A Playable CV",
      description: "Merge your way through Megan Williams' career story — eggs, dragons, and a map that heals as you play.",
      creator: "@denot",
      images: [{ url: expect.stringMatching(/\/merge\.png$/), alt: "Merge Me:gan — A Playable CV" }],
    });
  });

});

describe("a case study's metadata", () => {
  const project = { id: "repothem" };

  it("is written around the project's name and hook, on the page and its share card", () => {
    const meta = workMetadata(NONE, project, "/work/repothem");
    expect(meta.title).toBe("REPO THEM: case study - Denot");
    expect(meta.description).toBe("A website you write in Notion, with no admin to log in to and no build to run.");
    expect(meta.alternates).toEqual({ canonical: "/work/repothem" });
    expect(meta.openGraph).toMatchObject({ title: meta.title, description: meta.description, type: "article", siteName: "Denot" });
    expect(meta.twitter).toMatchObject({ title: meta.title, description: meta.description, card: "summary_large_image" });
    expect(meta.openGraph).not.toHaveProperty("images");
    expect(meta.twitter).not.toHaveProperty("images");
  });

  it("follows Notion's words for the project and for the title around it", () => {
    const meta = workMetadata({ copy: { "book.project.repothem.name": "Repo Them, renamed", "meta.work.title": "{name} | Work" }, pictures: {} }, project, "/work/repothem");
    expect(meta.title).toBe("Repo Them, renamed | Work");
  });

  it("keeps the site's share picture, on Open Graph and on X", () => {
    const meta = workMetadata({ copy: {}, pictures: { "meta.site.image": picture("s", "site.jpg") } }, project, "/work/repothem");
    const urls = (card: unknown) => (card as { images: { url: string }[] }).images.map((i) => i.url.split("/").pop());
    expect(urls(meta.openGraph)).toEqual(["site.jpg"]);
    expect(urls(meta.twitter)).toEqual(["site.jpg"]);
  });
});

describe("ownXCard", () => {
  it("is nothing without the page's own picture, even when the site has one", () => {
    expect(ownXCard({ copy: {}, pictures: { "meta.site.image": picture("s") } }, "meta.field-notes.image", { title: "Field Notes" })).toEqual({});
  });

  it("carries the page's own picture, title and words", () => {
    const card = ownXCard({ copy: {}, pictures: { "meta.field-notes.image": picture("f", "notes.png") } }, "meta.field-notes.image", { title: "Field Notes", description: "Notes." });
    expect(card.twitter).toMatchObject({ card: "summary_large_image", title: "Field Notes", description: "Notes.", images: [{ url: expect.stringMatching(/notes\.png$/) }] });
  });
});

describe("share pictures", () => {
  it("are none without a picture in the row", () => {
    expect(sharePicture({ copy: { "meta.home.image": "Words only" }, pictures: {} }, "meta.home.image")).toBeUndefined();
    expect(pagePicture(NONE, "meta.home.image")).toBeUndefined();
  });

  it("use the slot's default words as alt text when the row's Text is blank", () => {
    expect(sharePicture({ copy: { "meta.home.image": "" }, pictures: { "meta.home.image": picture("h") } }, "meta.home.image")?.alt).toBe("Denot; AppCraft for the Strange");
  });
});

describe("the structured data", () => {
  it("is exactly what layout.tsx wrote, with no Notion", () => {
    expect(structuredData({})).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": "https://denot.app/#website",
          url: "https://denot.app/",
          name: "Denot",
          description: "AppCraft for the Strange — carefully considered apps, websites, and digital worlds.",
          publisher: { "@id": "https://denot.app/#organization" },
        },
        {
          "@type": "Organization",
          "@id": "https://denot.app/#organization",
          name: "Denot",
          url: "https://denot.app/",
          founder: { "@id": "https://denot.app/#megan-williams" },
          sameAs: ["https://github.com/guttermoon"],
        },
        {
          "@type": "Person",
          "@id": "https://denot.app/#megan-williams",
          name: "Megan Williams",
          alternateName: ["Mae Wills", "Megan Aileen Williams"],
          jobTitle: "Strategic Learning and Experience Designer",
          worksFor: { "@id": "https://denot.app/#organization" },
          url: "https://denot.app/",
          address: { "@type": "PostalAddress", addressLocality: "London" },
          sameAs: [
            "https://www.linkedin.com/in/maewills/",
            "https://the-dots.com/users/megan-aileen-williams-151848",
            "https://github.com/guttermoon",
            "https://www.starboardmanifest.com",
          ],
        },
        {
          "@type": "SoftwareApplication",
          "@id": "https://www.starboardmanifest.com/#app",
          name: "Starboard Manifest",
          url: "https://www.starboardmanifest.com",
          applicationCategory: "LifestyleApplication",
          operatingSystem: "iOS, Android, Web",
          author: { "@id": "https://denot.app/#megan-williams" },
          publisher: { "@id": "https://denot.app/#organization" },
        },
      ],
    });
  });

  it("takes Notion's words", () => {
    const graph = structuredData({ "jsonld.person.jobTitle": "Designer, from Notion" })["@graph"];
    expect(graph[2]).toMatchObject({ jobTitle: "Designer, from Notion" });
  });
});
