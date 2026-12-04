/**
 * What each page tells search engines and share cards, from Site Copy slots
 * (`meta.*`, `jsonld.*`), so titles, descriptions, keywords, share text and
 * share pictures are edited in Notion like every other word.
 *
 * A share picture is a Site Copy row with a picture in its Image property:
 * `meta.<page>.image` for one page, `meta.site.image` for every page without
 * its own. The row's Text is the picture's alt text. With no picture, a page
 * shares as it did before: no image.
 */
import type { Metadata } from "next"

import type { SiteContent } from "@/lib/content/store"
import { mediaUrl } from "@/lib/field-notes/media"
import { SITE_URL } from "@/lib/notion/config"
import { ABOUT_PATH, ORGANIZATION_ID, PERSON, PERSON_ID, SAME_AS, STARBOARD_ID, WEBSITE_ID } from "@/lib/site/person"
import { personWithWords } from "./pages"
import { copyText, fillIn, type SiteCopy, type SlotKey } from "./slots"

export type SharePicture = { url: string; alt: string }

/** A comma-separated slot as a list ("a, b, c"). */
export const listOf = (text: string): string[] =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

/** A picture slot's picture, as an absolute address, with its row's words as alt text. */
export function sharePicture(content: Pick<SiteContent, "copy" | "pictures">, key: SlotKey): SharePicture | undefined {
  const ref = content.pictures[key]
  return ref ? { url: `${SITE_URL}${mediaUrl(ref, "share")}`, alt: copyText(content.copy, key) } : undefined
}

/** A page's own share picture, else the site's. */
export function pagePicture(content: Pick<SiteContent, "copy" | "pictures">, key: SlotKey): SharePicture | undefined {
  return sharePicture(content, key) ?? sharePicture(content, "meta.site.image")
}

/**
 * The card drawn from her name and roles (src/app/opengraph-image.tsx): what a
 * page shares when Notion has no picture for it, so no link to the site ever
 * shares bare.
 */
export function drawnPicture(copy: SiteCopy): SharePicture {
  const t = (key: SlotKey) => copyText(copy, key)
  const roles = resolveRoles(copy).join(", ")
  return { url: `${SITE_URL}/opengraph-image`, alt: fillIn(t("meta.share.alt"), { name: t("meta.site.author"), roles }) }
}

const resolveRoles = (copy: SiteCopy): string[] => personWithWords((key) => copyText(copy, key)).roles

const images = (picture: SharePicture) => ({ images: [picture] })

/** The share card every page starts from (layout.tsx), as it was written there. */
function siteShare(copy: SiteCopy) {
  const t = (key: SlotKey) => copyText(copy, key)
  return {
    openGraph: {
      title: t("meta.site.share.title"),
      description: t("meta.site.share.description"),
      type: "website" as const,
      siteName: t("meta.site.name"),
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image" as const,
      title: t("meta.site.share.title"),
      description: t("meta.site.share.description"),
    },
  }
}

/** The whole site's metadata, for the root layout: every page starts from this. */
export function siteMetadata(content: Pick<SiteContent, "copy" | "pictures">): Metadata {
  const t = (key: SlotKey) => copyText(content.copy, key)
  const share = siteShare(content.copy)
  const picture = sharePicture(content, "meta.site.image") ?? drawnPicture(content.copy)
  return {
    metadataBase: new URL(SITE_URL),
    title: t("meta.site.title"),
    description: t("meta.site.description"),
    alternates: { canonical: "/" },
    // No icons here: src/app/favicon.ico, icon.svg and apple-icon.png are the
    // stamp's (docs/brand.md), and Next writes their links itself.
    keywords: listOf(t("meta.site.keywords")),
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
  }
}

/**
 * One designed page's metadata, over the site's. A page with its own share
 * picture repeats the site's share card with that picture (a page's share card
 * replaces the site's whole); one without keeps the site's.
 */
export function pageMetadata(content: Pick<SiteContent, "copy" | "pictures">, page: "home" | "privacy" | "terms", path: string): Metadata {
  const t = (key: SlotKey) => copyText(content.copy, key)
  const own = sharePicture(content, `meta.${page}.image` as SlotKey)
  const share = own ? siteShare(content.copy) : undefined
  return {
    ...(page !== "home" ? { title: t(`meta.${page}.title` as SlotKey), description: t(`meta.${page}.description` as SlotKey) } : {}),
    alternates: { canonical: path },
    ...(share && own ? { openGraph: { ...share.openGraph, images: [own] }, twitter: { ...share.twitter, images: [own] } } : {}),
  }
}

/**
 * A case study's metadata (/work/<id>): the title and description are written
 * around the project's own name and hook, on the page and on its share card.
 * A page's share card replaces the site's whole, so it carries the site's
 * picture itself, on Open Graph and on X alike.
 */
export function workMetadata(content: Pick<SiteContent, "copy" | "pictures">, project: { id: string }, path: string): Metadata {
  const t = (key: SlotKey) => copyText(content.copy, key)
  const values = { name: t(`book.project.${project.id}.name`), hook: t(`book.project.${project.id}.hook`) }
  return studyMetadata(content, fillIn(t("meta.work.title"), values), fillIn(t("meta.work.description"), values), path)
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
  const t = (key: SlotKey) => copyText(content.copy, key)
  const values = { name: entry.name, hook: entry.tagline, kind: entry.kind }
  const title = fillIn(t(entry.clientWork ? "meta.work.client.title" : "meta.work.title"), values)
  const metadata = studyMetadata(content, title, fillIn(t("meta.work.description"), values), path)
  if (!entry.clientWork) return metadata
  return { ...metadata, robots: { index: false, follow: true, googleBot: { index: false, follow: true } } }
}

/** A case study's title and description, on the page and on its share card,
 *  which carries the site's picture (or the drawn card). */
function studyMetadata(content: Pick<SiteContent, "copy" | "pictures">, title: string, description: string, path: string): Metadata {
  const share = siteShare(content.copy)
  const picture = images(sharePicture(content, "meta.site.image") ?? drawnPicture(content.copy))
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...share.openGraph, title, description, type: "article", ...picture },
    twitter: { ...share.twitter, title, description, ...picture },
  }
}

/**
 * A page's own share picture on X as well. A page that sets only Open Graph
 * keeps the X card it inherits from the layout, which carries the site's
 * picture, so X would show the site's picture while everything else shows the
 * page's. With no picture of its own the page adds nothing, and inherits as before.
 */
export function ownXCard(
  content: Pick<SiteContent, "copy" | "pictures">,
  key: SlotKey,
  text: { title: string; description?: string },
): Pick<Metadata, "twitter"> {
  const own = sharePicture(content, key)
  if (!own) return {}
  return {
    twitter: {
      card: "summary_large_image",
      title: text.title,
      ...(text.description ? { description: text.description } : {}),
      images: [own],
    },
  }
}

/** The merge game's metadata (/merge): its own title, keywords and share
 *  card, with its own share picture, else the site's. */
export function mergeMetadata(content: Pick<SiteContent, "copy" | "pictures">): Metadata {
  const t = (key: SlotKey) => copyText(content.copy, key)
  return {
    title: t("meta.merge.title"),
    description: t("meta.merge.description"),
    alternates: { canonical: "/merge" },
    keywords: listOf(t("meta.merge.keywords")),
    openGraph: {
      title: t("meta.merge.share.title"),
      description: t("meta.merge.share.description"),
      type: "website",
      ...images(pagePicture(content, "meta.merge.image") ?? drawnPicture(content.copy)),
    },
    ...ownXCard(content, "meta.merge.image", { title: t("meta.merge.share.title"), description: t("meta.merge.share.description") }),
  }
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
  const t = (key: SlotKey) => copyText(content.copy, key)
  const title = t(`meta.${page}.title` as SlotKey)
  // The About page is described by her one-sentence bio, the same words everywhere.
  const description = page === "about" ? t("profile.description") : t(`meta.${page}.description` as SlotKey)
  const share = siteShare(content.copy)
  const picture = images(pagePicture(content, `meta.${page}.image` as SlotKey) ?? drawnPicture(content.copy))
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
  }
}

/** Megan, as every page's structured data describes her. `extra` lets the CV
 *  add employers and education, and the pages her portrait from Notion
 *  (`image`, src/lib/site/author.ts). */
export function personJsonLd(copy: SiteCopy, extra: Record<string, unknown> = {}) {
  const t = (key: SlotKey) => copyText(copy, key)
  const person = personWithWords(t)
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: t("meta.site.author"),
    givenName: PERSON.givenName,
    additionalName: PERSON.additionalName,
    familyName: PERSON.familyName,
    alternateName: listOf(t("jsonld.person.alternateNames")),
    description: person.description,
    jobTitle: person.jobTitle,
    url: `${SITE_URL}${ABOUT_PATH}`,
    mainEntityOfPage: `${SITE_URL}${ABOUT_PATH}`,
    ...(PERSON.image ? { image: `${SITE_URL}${PERSON.image}` } : {}),
    email: PERSON.email,
    worksFor: { "@id": ORGANIZATION_ID },
    homeLocation: { "@type": "City", name: t("jsonld.person.locality") },
    address: { "@type": "PostalAddress", addressLocality: t("jsonld.person.locality"), addressCountry: PERSON.country },
    knowsAbout: listOf(person.knowsAbout),
    sameAs: [...SAME_AS],
    ...extra,
  }
}

/** What search engines are told about Denot, Megan and Starboard (layout.tsx).
 *  `portrait` is her picture's absolute address, when she has one. */
export function structuredData(copy: SiteCopy, portrait?: string) {
  const t = (key: SlotKey) => copyText(copy, key)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: `${SITE_URL}/`,
        name: t("meta.site.name"),
        alternateName: t("meta.site.author"),
        description: t("jsonld.website.description"),
        inLanguage: "en",
        publisher: { "@id": ORGANIZATION_ID },
        about: { "@id": PERSON_ID },
      },
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: t("meta.site.name"),
        legalName: t("jsonld.organization.legalName"),
        description: t("jsonld.organization.description"),
        url: `${SITE_URL}/`,
        email: PERSON.email,
        founder: { "@id": PERSON_ID },
        address: { "@type": "PostalAddress", addressLocality: t("jsonld.person.locality"), addressCountry: PERSON.country },
        sameAs: ["https://github.com/maewills"],
      },
      personJsonLd(copy, portrait ? { image: portrait } : {}),
      {
        "@type": "SoftwareApplication",
        "@id": STARBOARD_ID,
        name: t("jsonld.app.name"),
        url: "https://www.starboardmanifest.com",
        applicationCategory: "LifestyleApplication",
        operatingSystem: t("jsonld.app.os"),
        author: { "@id": PERSON_ID },
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  }
}
