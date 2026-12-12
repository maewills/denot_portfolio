/**
 * What each page tells search engines and share cards, from Site Copy slots
 * (`meta.*`, `jsonld.*`), so titles, descriptions, keywords, share text and
 * share pictures are edited in Notion like every other word.
 *
 * A share picture is a Site Copy row with a picture in its Image property:
 * `meta.<page>.image` for one page, `meta.site.image` for every page without
 * its own. The row's Text is the picture's alt text. With no picture, a page
 * shares as it did before: no image.
 *
 * The structured data (schema.org JSON-LD) is drawn from the same slots, in
 * ./jsonld.ts.
 */
import type { Metadata } from "next";

import type { SiteContent } from "@/lib/content/store";
import { mediaUrl } from "@/lib/media/media";
import { OG_LOCALE, SITE_URL } from "@/lib/site-url";
import { ABOUT_PATH, PERSON } from "@/lib/site/person";
import { personWithWords } from "@/lib/copy/profile";
import { copyReader, copyText, type SiteCopy, type SlotKey } from "@/lib/copy/slots";
import { fillIn } from "@/lib/copy/reader";
import { projectKey } from "@/lib/copy/projects";

export type SharePicture = { url: string; alt: string };

/** A comma-separated slot as a list ("a, b, c"). */
export const commaList = (text: string): string[] =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** A picture slot's picture, as an absolute address, with its row's words as alt text. */
export function sharePicture(content: Pick<SiteContent, "copy" | "pictures">, key: SlotKey): SharePicture | undefined {
  const ref = content.pictures[key];
  return ref ? { url: `${SITE_URL}${mediaUrl(ref, "share")}`, alt: copyText(content.copy, key) } : undefined;
}

/** A page's own share picture, else the site's. */
export function pagePicture(content: Pick<SiteContent, "copy" | "pictures">, key: SlotKey): SharePicture | undefined {
  return sharePicture(content, key) ?? sharePicture(content, "meta.site.image");
}

/**
 * The card drawn from her name and roles (src/app/opengraph-image/route.tsx): what a
 * page shares when Notion has no picture for it, so no link to the site ever
 * shares bare.
 */
export function drawnPicture(copy: SiteCopy): SharePicture {
  const t = copyReader(copy);
  const roles = resolveRoles(copy).join(", ");
  return { url: `${SITE_URL}/opengraph-image`, alt: fillIn(t("meta.share.alt"), { name: t("meta.site.author"), roles }) };
}

const resolveRoles = (copy: SiteCopy): string[] => personWithWords(copyReader(copy)).roles;

const images = (picture: SharePicture) => ({ images: [picture] });

/** The share card every page starts from (layout.tsx), as it was written there. */
function siteShare(copy: SiteCopy) {
  const t = copyReader(copy);
  return {
    openGraph: {
      title: t("meta.site.share.title"),
      description: t("meta.site.share.description"),
      type: "website" as const,
      siteName: t("meta.site.name"),
      locale: OG_LOCALE,
    },
    twitter: {
      card: "summary_large_image" as const,
      title: t("meta.site.share.title"),
      description: t("meta.site.share.description"),
    },
  };
}

/** The whole site's metadata, for the root layout: every page starts from this. */
export function siteMetadata(content: Pick<SiteContent, "copy" | "pictures">): Metadata {
  const t = copyReader(content.copy);
  const share = siteShare(content.copy);
  const picture = sharePicture(content, "meta.site.image") ?? drawnPicture(content.copy);
  return {
    metadataBase: new URL(SITE_URL),
    title: t("meta.site.title"),
    description: t("meta.site.description"),
    // No canonical here. Every page inherits this, so a canonical of "/" would
    // tell Google that any page which sets none (the 404, the style sample) is
    // a copy of the home page. Each page names its own address (pageMetadata,
    // sitePageMetadata, studyMetadata, and the Field Notes pages).
    // No icons here: src/app/favicon.ico, icon.svg and apple-icon.png are the
    // stamp's (docs/brand.md), and Next writes their links itself.
    keywords: commaList(t("meta.site.keywords")),
    authors: [{ name: t("meta.site.author"), url: `${SITE_URL}${ABOUT_PATH}` }, { name: t("meta.site.name") }],
    // Set these on Vercel to prove the site is yours to Google Search Console
    // and Bing Webmaster Tools (docs/seo.md). Unset, no tag is written.
    verification: {
      ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
      ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
    },
    creator: t("meta.site.author"),
    publisher: t("meta.site.name"),
    formatDetection: { email: false, address: false, telephone: false },
    openGraph: { ...share.openGraph, ...images(picture) },
    twitter: { ...share.twitter, ...images(picture) },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
    },
  };
}

/**
 * One designed page's metadata, over the site's. Its share card is the site's
 * words at the page's own address (a page's share card replaces the site's
 * whole, so it repeats them), with the page's own picture when it has one,
 * else the site's, else the drawn card; X keeps the site's card unless the
 * page has a picture of its own.
 */
export function pageMetadata(content: Pick<SiteContent, "copy" | "pictures">, page: "home" | "privacy" | "terms", path: string): Metadata {
  const t = copyReader(content.copy);
  const own = sharePicture(content, `meta.${page}.image`);
  const share = siteShare(content.copy);
  const picture = own ?? sharePicture(content, "meta.site.image") ?? drawnPicture(content.copy);
  return {
    ...(page !== "home" ? { title: t(`meta.${page}.title`), description: t(`meta.${page}.description`) } : {}),
    alternates: { canonical: path },
    openGraph: { ...share.openGraph, url: path, images: [picture] },
    ...(own ? { twitter: { ...share.twitter, images: [own] } } : {}),
  };
}

/** A hook or a tagline as a sentence, for words that follow it in a
 *  description (`{sentence}`): ended with a full stop unless it ends one already. */
export function asSentence(words: string): string {
  const said = words.trim();
  return !said || /[.!?\u2026]["'\u2019\u201d)]*$/.test(said) ? said : `${said}.`;
}

/**
 * A case study's metadata (/work/<id>): the title and description are written
 * around the project's own name and hook, on the page and on its share card.
 * A page's share card replaces the site's whole, so it carries the site's
 * picture itself, on Open Graph and on X alike.
 */
export function workMetadata(content: Pick<SiteContent, "copy" | "pictures">, project: { id: string }, path: string): Metadata {
  const t = copyReader(content.copy);
  const hook = t(projectKey(project.id, "hook"));
  const values = { name: t(projectKey(project.id, "name")), hook, sentence: asSentence(hook) };
  return studyMetadata(content, fillIn(t("meta.work.title"), values), fillIn(t("meta.work.description"), values), path);
}

/**
 * The case study of a piece of work outside the book (src/lib/site/portfolio.ts),
 * with its words: written around its name and line, as a Selected Work
 * study's. Client work stays low key: its title is the kind of work
 * (`meta.work.client.title`), naming no client, and search engines are asked
 * to leave the page out of their results, so a client's name never heads one.
 */
export function entryMetadata(
  content: Pick<SiteContent, "copy" | "pictures">,
  entry: { name: string; tagline: string; kind: string; clientWork?: boolean },
  path: string,
): Metadata {
  const t = copyReader(content.copy);
  const values = { name: entry.name, hook: entry.tagline, sentence: asSentence(entry.tagline), kind: entry.kind };
  const title = fillIn(t(entry.clientWork ? "meta.work.client.title" : "meta.work.title"), values);
  const metadata = studyMetadata(content, title, fillIn(t("meta.work.description"), values), path);
  if (!entry.clientWork) return metadata;
  return { ...metadata, robots: { index: false, follow: true, googleBot: { index: false, follow: true } } };
}

/** A case study's title and description, on the page and on its share card,
 *  which carries the site's picture (or the drawn card). */
function studyMetadata(content: Pick<SiteContent, "copy" | "pictures">, title: string, description: string, path: string): Metadata {
  const share = siteShare(content.copy);
  const picture = images(sharePicture(content, "meta.site.image") ?? drawnPicture(content.copy));
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...share.openGraph, title, description, type: "article", url: path, ...picture },
    twitter: { ...share.twitter, title, description, ...picture },
  };
}

/**
 * A page's X card: its own words and the picture its Open Graph card shares.
 * A page that sets only Open Graph keeps the X card it inherits from the
 * layout, which carries the home page's words, so X would show the home
 * page's title under a link to this one.
 */
export function xCard(picture: SharePicture, text: { title: string; description?: string }): Pick<Metadata, "twitter"> {
  return {
    twitter: {
      card: "summary_large_image",
      title: text.title,
      ...(text.description ? { description: text.description } : {}),
      images: [picture],
    },
  };
}

/**
 * A page about Megan (/about, /cv, /work, /art, /links): its own title and
 * description, its canonical address, and a share card with its own picture
 * (`meta.<page>.image`), else the site's, else the drawn one.
 */
export function sitePageMetadata(
  content: Pick<SiteContent, "copy" | "pictures">,
  page: "about" | "cv" | "portfolio" | "art" | "links" | "support",
  path: string,
  type: "website" | "profile" = "website",
): Metadata {
  const t = copyReader(content.copy);
  const title = t(`meta.${page}.title`);
  // The About page is described by her one-sentence bio, the same words everywhere.
  const description = page === "about" ? t("profile.description") : t(`meta.${page}.description`);
  const share = siteShare(content.copy);
  const picture = images(pagePicture(content, `meta.${page}.image`) ?? drawnPicture(content.copy));
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...share.openGraph,
      title,
      description,
      type,
      url: path,
      ...(type === "profile" ? { firstName: PERSON.givenName, lastName: PERSON.familyName } : {}),
      ...picture,
    },
    twitter: { ...share.twitter, title, description, ...picture },
  };
}
