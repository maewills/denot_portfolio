// @vitest-environment node
/**
 * The metadata, built from slots: each expected value below is what a page
 * says with nothing in Notion. The site names Megan Aileen Williams in its
 * title, description and structured data, and a page with no picture in
 * Notion shares the card drawn from her name (src/app/opengraph-image/route.tsx).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MediaRef } from "@/lib/notion/types";
import { asSentence, drawnPicture, entryMetadata, pageMetadata, pagePicture, sharePicture, siteMetadata, workMetadata, xCard } from "./metadata";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { fillIn } from "@/lib/copy/reader";
import { ENTRIES, entryUrl } from "@/lib/site/portfolio";
import { projects, workUrl } from "@/lib/site/projects";
import { structuredData, studyJsonLd } from "./jsonld";

const NONE = { copy: {}, pictures: {} };

/** The card every page shares when Notion holds no picture for it. */
const DRAWN = { url: "https://denot.app/opengraph-image", alt: "Megan Aileen Williams: Founder, Builder, Designer, Artist" };

const picture = (id: string, name = "share.png"): MediaRef => ({ owner: "page", id, field: "prop", prop: "Image", index: 0, v: "2026-11-30T10:00:00.000Z", name });

beforeEach(() => vi.stubEnv("MEDIA_SIGNING_KEY", "metadata-test"));
afterEach(() => vi.unstubAllEnvs());

describe("the site's metadata", () => {
  it("names no canonical, so a page that sets none (the 404, the style sample) is never filed as the home page", () => {
    expect(siteMetadata(NONE)).not.toHaveProperty("alternates");
  });

  it("names the studio and Megan, with no Notion", () => {
    const meta = siteMetadata(NONE);
    expect(meta.metadataBase?.toString()).toBe("https://denot.app/");
    expect({ ...meta, metadataBase: undefined }).toEqual({
      metadataBase: undefined,
      title: "Denot · AppCraft for the Strange, by Megan Aileen Williams",
      description: "Denot is the London studio of Megan Aileen Williams, product, UX and web designer: carefully considered apps, websites, and digital worlds.",
      keywords: [
        "Megan Aileen Williams",
        "Megan Williams",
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
        title: "Denot · Making. Marking. Meaning.",
        description: "We design and build carefully considered apps, websites, and digital worlds.",
        type: "website",
        siteName: "Denot",
        locale: "en_GB",
        images: [DRAWN],
      },
      twitter: {
        card: "summary_large_image",
        title: "Denot · Making. Marking. Meaning.",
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
    const meta = siteMetadata({ copy: { "meta.site.image": "A crescent over Denot" }, pictures: { "meta.site.image": picture("12345678-90ab-4cde-8f01-23456789abcd") } });
    const og = meta.openGraph as { images: { url: string; alt: string }[] };
    expect(og.images).toEqual([{ url: expect.stringMatching(/^https:\/\/denot\.app\/media\/[^/]+\/share\.png$/), alt: "A crescent over Denot" }]);
    expect((meta.twitter as { images: unknown }).images).toEqual(og.images);
  });
});

describe("a page's metadata", () => {
  /** The site's share card, at a page's own address, with the drawn picture. */
  const siteCardAt = (url: string) => ({
    title: "Denot · Making. Marking. Meaning.",
    description: "We design and build carefully considered apps, websites, and digital worlds.",
    type: "website",
    siteName: "Denot",
    locale: "en_GB",
    url,
    images: [DRAWN],
  });

  it("is the privacy and terms pages' titles, what each page says, each page's own canonical, and the site's share card at its address", () => {
    expect(pageMetadata(NONE, "privacy", "/privacy")).toEqual({
      title: "Privacy Policy - Denot",
      description: "What the Denot website collects, the cookies it sets, the analytics that run only with your consent, and your rights over your information.",
      alternates: { canonical: "/privacy" },
      openGraph: siteCardAt("/privacy"),
    });
    expect(pageMetadata(NONE, "terms", "/terms")).toEqual({
      title: "Terms of Service - Denot",
      description: "The terms for using the Denot website and its services: what Denot provides, what it asks of you, who owns the work, and how client work is handled.",
      alternates: { canonical: "/terms" },
      openGraph: siteCardAt("/terms"),
    });
  });

  it("leaves the home page's title and X card to the site's, and shares the site's card at the home page's address", () => {
    expect(pageMetadata(NONE, "home", "/")).toEqual({ alternates: { canonical: "/" }, openGraph: siteCardAt("/") });
  });

  it("shares the site's picture from Notion when the page has none of its own, and keeps the site's X card", () => {
    const meta = pageMetadata({ copy: {}, pictures: { "meta.site.image": picture("s", "site.jpg") } }, "terms", "/terms");
    expect((meta.openGraph as { images: { url: string }[] }).images.map((i) => i.url.split("/").pop())).toEqual(["site.jpg"]);
    expect(meta.twitter).toBeUndefined();
  });

  it("repeats the site's share card with a page's own picture", () => {
    const meta = pageMetadata({ copy: {}, pictures: { "meta.privacy.image": picture("p") } }, "privacy", "/privacy");
    expect(meta.openGraph).toMatchObject({ title: "Denot · Making. Marking. Meaning.", siteName: "Denot", url: "/privacy", images: [{ url: expect.stringContaining("https://denot.app/media/") }] });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", images: [{ url: expect.stringContaining("https://denot.app/media/") }] });
    // no handle on X is credited: none is confirmed as Megan's
    expect(meta.twitter).not.toHaveProperty("creator");
  });
});

describe("a case study's metadata", () => {
  const project = { id: "repothem" };

  it("is written around the project's name and hook, on the page and its share card", () => {
    const meta = workMetadata(NONE, project, "/work/repothem");
    expect(meta.title).toBe("REPO THEM: case study - Denot");
    expect(meta.description).toBe("A website you write in Notion, with no admin to log in to and no build to run. A case study by Megan Aileen Williams.");
    expect(meta.alternates).toEqual({ canonical: "/work/repothem" });
    // at the study's own address, so a share is credited to it
    expect(meta.openGraph).toMatchObject({ title: meta.title, description: meta.description, type: "article", siteName: "Denot", url: "/work/repothem" });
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

describe("xCard", () => {
  it("carries the page's own title, words and picture, so X never shows the home page's words under it", () => {
    expect(xCard(DRAWN, { title: "Field Notes", description: "Notes." })).toEqual({
      twitter: { card: "summary_large_image", title: "Field Notes", description: "Notes.", images: [DRAWN] },
    });
  });

  it("leaves the description out when the page has none", () => {
    expect(xCard(DRAWN, { title: "Field Notes" }).twitter).not.toHaveProperty("description");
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
    expect(drawnPicture({ "meta.site.author": "A. N. Other", "profile.role.1": "Maker" }).alt).toBe("A. N. Other: Maker, Builder, Designer, Artist");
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
          description: "AppCraft for the Strange: carefully considered apps, websites, and digital worlds.",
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
          // the stamp, square, as the logo search results show beside the studio's name
          logo: {
            "@type": "ImageObject",
            "@id": "https://denot.app/#logo",
            url: "https://denot.app/brand/denot-stamp.png",
            contentUrl: "https://denot.app/brand/denot-stamp.png",
            width: 4096,
            height: 4096,
            caption: "Denot",
          },
          image: { "@id": "https://denot.app/#logo" },
        },
        {
          "@type": "Person",
          "@id": "https://denot.app/#megan-williams",
          name: "Megan Aileen Williams",
          givenName: "Megan",
          additionalName: "Aileen",
          familyName: "Williams",
          alternateName: ["Megan Williams"],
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
            "https://github.com/maewills",
            "https://www.linkedin.com/in/maewills/",
            "https://www.threads.com/@maewills",
            "https://bsky.app/profile/maewills.bsky.social",
          ],
        },
      ],
    });
  });

  it("names only the site, the studio and Megan: a node here is on every page, so an app here would be on /privacy too", () => {
    const types = structuredData({})["@graph"].map((node) => node["@type"]);
    expect(types).toEqual(["WebSite", "Organization", "Person"]);
  });

  it("takes Notion's words", () => {
    const graph = structuredData({ "profile.jobTitle": "Designer, from Notion", "meta.site.author": "A. N. Other" })["@graph"];
    expect(graph[2]).toMatchObject({ jobTitle: "Designer, from Notion", name: "A. N. Other" });
  });
});

describe("a case study's structured data (studyJsonLd)", () => {
  const facts = {
    path: "/work/my-thing",
    name: "My Thing",
    description: "A thing, in a sentence.",
    pictures: [
      { src: "/work/my thing.jpg", alt: "", width: 10, height: 10 },
      { src: "/media/page/abc/cover/1", alt: "", remote: true as const },
    ],
  };

  it("names the work, its maker by her @id, its pictures at full addresses, and the trail from Work", () => {
    const [work, crumbs] = studyJsonLd({}, { ...facts, kind: "Event website", year: " 2024 ", site: "https://example.com/" });
    expect(work).toEqual({
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "@id": "https://denot.app/work/my-thing#work",
      name: "My Thing",
      description: "A thing, in a sentence.",
      url: "https://denot.app/work/my-thing",
      mainEntityOfPage: "https://denot.app/work/my-thing",
      creator: { "@id": "https://denot.app/#megan-williams" },
      author: { "@id": "https://denot.app/#megan-williams" },
      genre: "Event website",
      dateCreated: "2024",
      // a file is escaped as a URL; Notion's picture is asked for at a share card's width
      image: ["https://denot.app/work/my%20thing.jpg", expect.stringMatching(/^https:\/\/denot\.app\/media\/page\/abc\/cover\/1(\?w=\d+)?$/)],
      sameAs: ["https://example.com/"],
      inLanguage: "en",
    });
    expect(crumbs).toMatchObject({ "@type": "BreadcrumbList" });
    const trail = (crumbs as { itemListElement: { name: string; item: string }[] }).itemListElement;
    expect(trail.map((crumb) => crumb.name)).toEqual([DEFAULT_COPY["meta.site.name"], DEFAULT_COPY["jsonld.crumb.work"], "My Thing"]);
  });

  it("claims no date it cannot stand behind, and leaves out what the work does not have", () => {
    const [work] = studyJsonLd({}, { ...facts, year: "Ongoing", pictures: [] }) as Record<string, unknown>[];
    expect(work).not.toHaveProperty("dateCreated");
    expect(work).not.toHaveProperty("genre");
    expect(work).not.toHaveProperty("image");
    expect(work).not.toHaveProperty("sameAs");
    expect(work).not.toHaveProperty("about");
  });

  it("names the work by the id its own site gives it, and leaves describing it to that site", () => {
    const [work] = studyJsonLd({}, { ...facts, site: "https://example.com/", about: "https://example.com/#app" }) as Record<string, unknown>[];
    expect(work.about).toEqual({ "@id": "https://example.com/#app" });
  });

  it("names Starboard by the id starboardmanifest.com gives the app", () => {
    expect(projects.find((project) => project.id === "starboard")?.site?.graphId).toBe("https://www.starboardmanifest.com/#app");
  });

  it("takes Notion's words for the trail", () => {
    const [, crumbs] = studyJsonLd({ "jsonld.crumb.work": "Projects, from Notion" }, facts);
    expect((crumbs as { itemListElement: { name: string }[] }).itemListElement[1].name).toBe("Projects, from Notion");
  });
});

describe("what a search result shows of each page, in the code's words", () => {
  // Google shows about 160 characters of a description and 60 of a title;
  // under 50, a description says too little to be chosen over the page's text
  const fits = (description: string) => description.length >= 50 && description.length <= 160;

  it("describes every page in 50 to 160 characters", () => {
    const fixed = Object.entries(DEFAULT_COPY).filter(([key, words]) => /^meta\..+\.description$/.test(key) && !/\{\w+\}/.test(words!));
    expect(fixed.length).toBeGreaterThan(8);
    for (const [key, words] of fixed) expect(fits(words!), `${key}: ${words!.length} characters`).toBe(true);
    for (const tag of ["CSS", "Accessibility"]) {
      const words = fillIn(DEFAULT_COPY["meta.field-notes.tag.description"]!, { tag });
      expect(fits(words), `a tag page: ${words.length} characters`).toBe(true);
    }
  });

  it("describes every case study and every other piece of work in 50 to 160 characters, titled within 60", () => {
    const studies = [
      ...projects.map((project) => workMetadata(NONE, project, workUrl(project))),
      ...ENTRIES.map((entry) => entryMetadata(NONE, entry, entryUrl(entry))),
    ];
    expect(studies.length).toBe(projects.length + ENTRIES.length);
    for (const meta of studies) {
      expect(fits(String(meta.description)), `${String(meta.title)}: ${String(meta.description).length} characters`).toBe(true);
      expect(String(meta.title).length, String(meta.title)).toBeLessThanOrEqual(60);
    }
  });

  it("titles every page within 60 characters", () => {
    for (const [key, words] of Object.entries(DEFAULT_COPY).filter(([key, words]) => /^meta\..+\.title$/.test(key) && !/\{\w+\}/.test(words!)))
      expect(words!.length, key).toBeLessThanOrEqual(60);
  });

  it("ends a hook as a sentence before the words after it, and leaves one that ends already", () => {
    expect(asSentence("Sixteen cards from sailor tattoo lore")).toBe("Sixteen cards from sailor tattoo lore.");
    expect(asSentence("The sea, by the hour.")).toBe("The sea, by the hour.");
    expect(asSentence("Who goes there?")).toBe("Who goes there?");
    expect(asSentence("And then\u2026")).toBe("And then\u2026");
    expect(asSentence("\u201cBoo.\u201d")).toBe("\u201cBoo.\u201d");
    expect(asSentence("  spaced out  ")).toBe("spaced out.");
    expect(asSentence("")).toBe("");
    // a description is one sentence after the next, never a stop doubled
    expect(entryMetadata(NONE, { name: "Tide Tables", tagline: "The sea, by the hour.", kind: "App" }, "/work/tide-tables").description).toBe("The sea, by the hour. A case study by Megan Aileen Williams.");
  });
});
