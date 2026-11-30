// @vitest-environment node
/**
 * The metadata, built from slots: each expected value below is what a page
 * says with nothing in Notion. The site names Megan Aileen Williams in its
 * title, description and structured data, and a page with no picture in
 * Notion shares the card drawn from her name (src/app/opengraph-image.tsx).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MediaRef } from "@/lib/notion/types";
import { drawnPicture, mergeMetadata, ownXCard, pageMetadata, pagePicture, sharePicture, siteMetadata, structuredData, workMetadata } from "./metadata";

const NONE = { copy: {}, pictures: {} };

/** The card every page shares when Notion holds no picture for it. */
const DRAWN = { url: "https://denot.app/opengraph-image", alt: "Megan Aileen Williams: Founder, Builder, Designer, Artist" };

const picture = (id: string, name = "share.png"): MediaRef => ({ owner: "page", id, field: "prop", prop: "Image", index: 0, v: "2026-11-30T10:00:00.000Z", name });

beforeEach(() => vi.stubEnv("MEDIA_SIGNING_KEY", "metadata-test"));
afterEach(() => vi.unstubAllEnvs());

describe("the site's metadata", () => {
  it("names the studio and Megan, with no Notion", () => {
    const meta = siteMetadata(NONE);
    expect(meta.metadataBase?.toString()).toBe("https://denot.app/");
    expect({ ...meta, metadataBase: undefined }).toEqual({
      metadataBase: undefined,
      title: "Denot — AppCraft for the Strange, by Megan Aileen Williams",
      description: "Denot is the London studio of Megan Aileen Williams, product, UX and web designer: carefully considered apps, websites, and digital worlds.",
      alternates: { canonical: "/" },
      icons: { icon: "/favicon.ico", shortcut: "/favicon.ico", apple: "/favicon.ico" },
      keywords: [
        "Megan Aileen Williams",
        "Megan Williams",
        "Mae Wills",
        "product designer London",
        "UX designer",
        "web designer",
        "founder",
        "Denot",
        "Starboard Manifest",
        "The Dead Good Club",
        "digital experience design",
        "learning experience design",
      ],
      authors: [{ name: "Megan Aileen Williams", url: "https://denot.app/about" }, { name: "Denot" }],
      verification: {},
      creator: "Megan Aileen Williams",
      publisher: "Denot",
      formatDetection: { email: false, address: false, telephone: false },
      openGraph: {
        title: "Denot — Making. Marking. Meaning.",
        description: "We design and build carefully considered apps, websites, and digital worlds.",
        type: "website",
        siteName: "Denot",
        locale: "en_US",
        images: [DRAWN],
      },
      twitter: {
        card: "summary_large_image",
        title: "Denot — Making. Marking. Meaning.",
        description: "We design and build carefully considered apps, websites, and digital worlds.",
        images: [DRAWN],
      },
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
      },
    });
  });

  it("proves the site to Google and Bing only when their codes are set", () => {
    vi.stubEnv("GOOGLE_SITE_VERIFICATION", "google-code");
    vi.stubEnv("BING_SITE_VERIFICATION", "bing-code");
    expect(siteMetadata(NONE).verification).toEqual({ google: "google-code", other: { "msvalidate.01": "bing-code" } });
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
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: [{ url: expect.stringContaining("https://denot.app/media/") }] });
    // no handle on X is credited: none is confirmed as Megan's
    expect(meta.twitter).not.toHaveProperty("creator");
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
        images: [DRAWN],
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
    // with no picture in Notion, the drawn card, on Open Graph and on X alike
    expect(meta.openGraph).toMatchObject({ images: [DRAWN] });
    expect(meta.twitter).toMatchObject({ images: [DRAWN] });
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

  it("fall back to the drawn card, named in Notion's words", () => {
    expect(drawnPicture({})).toEqual(DRAWN);
    expect(drawnPicture({ "meta.site.author": "Mae Wills", "profile.role.1": "Maker" }).alt).toBe("Mae Wills: Maker, Builder, Designer, Artist");
  });
});

describe("the structured data", () => {
  it("says who made the site, her studio and her app, with no Notion", () => {
    expect(structuredData({})).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": "https://denot.app/#website",
          url: "https://denot.app/",
          name: "Denot",
          alternateName: "Megan Aileen Williams",
          description: "AppCraft for the Strange — carefully considered apps, websites, and digital worlds.",
          inLanguage: "en",
          publisher: { "@id": "https://denot.app/#organization" },
          about: { "@id": "https://denot.app/#megan-williams" },
        },
        {
          "@type": "Organization",
          "@id": "https://denot.app/#organization",
          name: "Denot",
          legalName: "Denot LTD",
          description: "Denot is the London studio of Megan Aileen Williams: carefully considered apps, websites and digital worlds.",
          url: "https://denot.app/",
          email: "hello@denot.app",
          founder: { "@id": "https://denot.app/#megan-williams" },
          address: { "@type": "PostalAddress", addressLocality: "London", addressCountry: "GB" },
          sameAs: ["https://github.com/guttermoon"],
        },
        {
          "@type": "Person",
          "@id": "https://denot.app/#megan-williams",
          name: "Megan Aileen Williams",
          givenName: "Megan",
          additionalName: "Aileen",
          familyName: "Williams",
          alternateName: ["Megan Williams", "Mae Wills"],
          description:
            "Megan Aileen Williams is a London-based product, UX and web designer, founder, builder and artist. She founded the studio Denot, the vision board app Starboard Manifest and The Dead Good Club.",
          jobTitle: "Product, UX and Web Designer",
          url: "https://denot.app/about",
          mainEntityOfPage: "https://denot.app/about",
          email: "hello@denot.app",
          worksFor: { "@id": "https://denot.app/#organization" },
          homeLocation: { "@type": "City", name: "London" },
          address: { "@type": "PostalAddress", addressLocality: "London", addressCountry: "GB" },
          knowsAbout: [
            "Product design",
            "UX design",
            "Web design",
            "Digital experience design",
            "Learning experience design",
            "Service and journey mapping",
            "Design systems",
            "Content systems",
            "AI-assisted product development",
            "Responsible AI",
            "Media literacy",
            "Lifecycle communication",
          ],
          sameAs: [
            "https://www.linkedin.com/in/maewills/",
            "https://www.threads.com/@maewills",
            "https://bsky.app/profile/maewills.bsky.social",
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
    const graph = structuredData({ "profile.jobTitle": "Designer, from Notion", "meta.site.author": "Mae Wills" })["@graph"];
    expect(graph[2]).toMatchObject({ jobTitle: "Designer, from Notion", name: "Mae Wills" });
  });
});
