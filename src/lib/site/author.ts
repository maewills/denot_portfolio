/**
 * Megan as an author: her Person row in Notion, where she has one.
 *
 * A Person row (Kind: Person) is anyone who writes a Field Note. Hers is
 * found by her name, written either way ("Megan Aileen Williams" or "Megan
 * Williams", any case). From it the site takes:
 *
 * - her portrait (Image, cut by Cover Position): the About page's title
 *   page, the round avatar on /links, the box under her notes, and the
 *   `image` in every page's structured data;
 * - her job title (Description) and bio (Author Bio, else Text): the box
 *   under her notes;
 * - Link: where her name in that box goes (left empty, /about).
 *
 * A note with no Author is hers. With no row, or no picture on it, the
 * pages go without (PERSON.image, a file under /public, is the fallback).
 * docs/field-notes.md, "People", says how to fill the row in.
 */
import { mediaUrl } from "@/lib/media/media";
import { sizedMedia } from "@/lib/media/display-widths";
import { personNamed, type Person } from "@/lib/notion/rows";
import { ABOUT_PATH, PERSON } from "@/lib/site/person";
import { SITE_URL } from "@/lib/site-url";

/** The names her row may go by. */
export const AUTHOR_NAMES = [PERSON.name, `${PERSON.givenName} ${PERSON.familyName}`] as const;

/** Whether a byline names Megan. */
export const isSiteAuthorName = (name: string | undefined, ...more: string[]): boolean =>
  Boolean(name) && Boolean(personNamed([{ name: name as string, role: "", bio: "" }], ...AUTHOR_NAMES, ...more));

/** Her Person row, if there is one. */
export const siteAuthor = (people: Person[]): Person | undefined => personNamed(people, ...AUTHOR_NAMES);

/**
 * Who wrote a note: the Person its Author names; Megan when it names nobody,
 * or names her without a row of its own. Undefined for a name with no row:
 * that byline is printed alone.
 */
export function noteAuthor(author: string | undefined, people: Person[], byline = ""): Person | undefined {
  if (!author || isSiteAuthorName(author, byline)) return personNamed(people, author ?? "") ?? siteAuthor(people);
  return personNamed(people, author);
}

/** Where a person's name links: their Link, else (for Megan) her About page. */
export function authorLink(person: Person): string | undefined {
  if (person.link) return person.link.startsWith(`${SITE_URL}/`) ? person.link.slice(SITE_URL.length) : person.link;
  return isSiteAuthorName(person.name) ? ABOUT_PATH : undefined;
}

/** A portrait: where it is served, where it is cut, and whether the media route serves it. */
export type Portrait = { src: string; at?: number; remote: boolean };

/** Megan's portrait: her Person row's picture, else PERSON.image, else none. */
export function portraitOf(people: Person[]): Portrait | undefined {
  const me = siteAuthor(people);
  if (me?.image) return { src: mediaUrl(me.image, "megan-aileen-williams"), ...(me.imageAt !== undefined ? { at: me.imageAt } : {}), remote: true };
  return PERSON.image ? { src: PERSON.image, remote: false } : undefined;
}

/** The portrait as an absolute address, for structured data and share cards. */
export const portraitUrl = (portrait: Portrait | undefined): string | undefined =>
  portrait ? `${SITE_URL}${portrait.remote ? sizedMedia(portrait.src, 1280) : portrait.src}` : undefined;
