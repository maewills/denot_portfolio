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

const images = (picture: SharePicture | undefined) => (picture ? { images: [picture] } : {})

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
      creator: t("meta.site.twitter"),
    },
  }
}

/** The whole site's metadata, for the root layout: every page starts from this. */
export function siteMetadata(content: Pick<SiteContent, "copy" | "pictures">): Metadata {
  const t = (key: SlotKey) => copyText(content.copy, key)
  const share = siteShare(content.copy)
  const picture = sharePicture(content, "meta.site.image")
  return {
    metadataBase: new URL(SITE_URL),
    title: t("meta.site.title"),
    description: t("meta.site.description"),
    alternates: { canonical: "/" },
    icons: { icon: "/favicon.ico", shortcut: "/favicon.ico", apple: "/favicon.ico" },
    keywords: listOf(t("meta.site.keywords")),
    authors: [{ name: t("meta.site.author"), url: "https://www.linkedin.com/in/maewills/" }, { name: t("meta.site.name") }],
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
  const title = fillIn(t("meta.work.title"), values)
  const description = fillIn(t("meta.work.description"), values)
  const share = siteShare(content.copy)
  const picture = images(sharePicture(content, "meta.site.image"))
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
      creator: copyText(content.copy, "meta.site.twitter"),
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
      ...images(pagePicture(content, "meta.merge.image")),
    },
    ...ownXCard(content, "meta.merge.image", { title: t("meta.merge.share.title"), description: t("meta.merge.share.description") }),
  }
}

/** What search engines are told about Denot, Megan and Starboard (layout.tsx). */
export function structuredData(copy: SiteCopy) {
  const t = (key: SlotKey) => copyText(copy, key)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://denot.app/#website",
        url: "https://denot.app/",
        name: t("meta.site.name"),
        description: t("jsonld.website.description"),
        publisher: { "@id": "https://denot.app/#organization" },
      },
      {
        "@type": "Organization",
        "@id": "https://denot.app/#organization",
        name: t("meta.site.name"),
        url: "https://denot.app/",
        founder: { "@id": "https://denot.app/#megan-williams" },
        sameAs: ["https://github.com/guttermoon"],
      },
      {
        "@type": "Person",
        "@id": "https://denot.app/#megan-williams",
        name: t("meta.site.author"),
        alternateName: listOf(t("jsonld.person.alternateNames")),
        jobTitle: t("jsonld.person.jobTitle"),
        worksFor: { "@id": "https://denot.app/#organization" },
        url: "https://denot.app/",
        address: { "@type": "PostalAddress", addressLocality: t("jsonld.person.locality") },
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
        name: t("jsonld.app.name"),
        url: "https://www.starboardmanifest.com",
        applicationCategory: "LifestyleApplication",
        operatingSystem: t("jsonld.app.os"),
        author: { "@id": "https://denot.app/#megan-williams" },
        publisher: { "@id": "https://denot.app/#organization" },
      },
    ],
  }
}
