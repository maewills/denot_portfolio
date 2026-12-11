/**
 * What the Field Notes pages tell search engines and share cards, in one
 * place so every page says it the same way.
 */
import type { SiteContent } from "@/lib/content/store";
import { wordsFor } from "@/lib/copy/slots";
import { FIELD_NOTES_SLOTS } from "@/lib/copy/surfaces";
import type { T } from "@/lib/copy/words";
import { SITE_URL } from "@/lib/site-url";
import type { FieldNote } from "@/lib/notion/rows";
import { isSiteAuthorName } from "@/lib/site/author";
import { mediaUrl } from "@/lib/media/media";
import { FIELD_NOTES_PATH, isoDate, noteDate, noteUrl } from "./select";

/** The site's own people and organisation, as layout.tsx's JSON-LD names them. */
export const AUTHOR_ID = `${SITE_URL}/#megan-williams`;
export const PUBLISHER_ID = `${SITE_URL}/#organization`;

/** Field Notes' words, from Notion where it has them. */
export const fieldNotesT = (content: Pick<SiteContent, "copy">): T => wordsFor(content.copy, FIELD_NOTES_SLOTS);

/** A note's cover as an absolute address, at a share card's width. */
export function coverImage(note: FieldNote): string | undefined {
  return note.cover ? `${SITE_URL}${mediaUrl(note.cover, "cover")}?w=1280` : undefined;
}

/**
 * A note's own drawn share card (src/app/field-notes/[slug]/share-card): what
 * it shares, and its structured data shows, when it has no cover and Notion
 * has no Field Notes picture.
 */
export const noteCardUrl = (note: Pick<FieldNote, "slug">): string => `${SITE_URL}${noteUrl(note)}/share-card`;

/** The Blog and its notes, for the index. */
export function blogJsonLd(notes: FieldNote[], description: string, t: T) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}${FIELD_NOTES_PATH}#blog`,
    name: t("field-notes.name"),
    description,
    url: `${SITE_URL}${FIELD_NOTES_PATH}`,
    inLanguage: "en",
    author: { "@id": AUTHOR_ID },
    publisher: { "@id": PUBLISHER_ID },
    isPartOf: { "@id": `${SITE_URL}/#website` },
    blogPost: notes.slice(0, 50).map((note) => ({
      "@type": "BlogPosting",
      headline: note.title,
      url: `${SITE_URL}${noteUrl(note)}`,
      datePublished: isoDate(noteDate(note)),
    })),
  };
}

/**
 * One note, for its page: the post and the trail back to Field Notes.
 * `image`: the picture the note shares (its page's notePicture); its cover
 * when not given.
 */
export function noteJsonLd(note: FieldNote, { authorName, wordCount, t, image = coverImage(note) }: { authorName: string; wordCount: number; t: T; image?: string }) {
  const url = `${SITE_URL}${noteUrl(note)}`;
  // her own notes point at the one Megan every page describes; a guest is named
  const isSiteAuthor = isSiteAuthorName(authorName, t("field-notes.note.author"));
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#post`,
      headline: note.title,
      ...(note.description ? { description: note.description } : {}),
      url,
      mainEntityOfPage: url,
      datePublished: isoDate(noteDate(note)),
      dateModified: note.lastEdited || isoDate(noteDate(note)),
      ...(image ? { image } : {}),
      author: isSiteAuthor ? { "@id": AUTHOR_ID } : { "@type": "Person", name: authorName },
      publisher: { "@id": PUBLISHER_ID },
      isPartOf: { "@id": `${SITE_URL}${FIELD_NOTES_PATH}#blog` },
      ...(note.tags.length ? { keywords: note.tags.map((t) => t.name).join(", ") } : {}),
      wordCount,
      inLanguage: "en",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t("meta.site.name"), item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: t("field-notes.name"), item: `${SITE_URL}${FIELD_NOTES_PATH}` },
        { "@type": "ListItem", position: 3, name: note.title, item: url },
      ],
    },
  ];
}
