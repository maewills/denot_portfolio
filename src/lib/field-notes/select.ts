/**
 * Which notes show, in what order, and how they are filed.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/content/select.ts).
 *
 * Pure functions over plain data, so tests load them as they are.
 */
import { undashedId } from "@/lib/notion/config";
import { slugify, wordSlug } from "@/lib/notion/properties";
import type { FieldNote } from "@/lib/notion/rows";
import type { Tag } from "@/lib/notion/types";

/** Where Field Notes lives on the site. */
export const FIELD_NOTES_PATH = "/field-notes";

/**
 * Whether a note is live at `now`. Undated notes are live; a date alone goes
 * live at midnight UTC that day; a date with a time goes live at that moment.
 * Decided at every render rather than in the query, so a note ticked and
 * dated ahead goes live on its own, with nothing changed in Notion.
 */
export function isLive(note: Pick<FieldNote, "date">, now: Date = new Date()): boolean {
  if (!note.date) return true;
  const at = Date.parse(note.date.length === 10 ? `${note.date}T00:00:00Z` : note.date);
  return Number.isNaN(at) || at <= now.getTime();
}

/** The date a note is filed under: its Published Date, else when it was made. */
export const noteDate = (note: FieldNote): string => note.date ?? note.created;

/** A note's date as a time, for sorting. */
const time = (note: FieldNote) => Date.parse(noteDate(note)) || 0;

/** Two notes with one address: the older keeps it, so a new note cannot
 *  quietly replace an old one's link. */
export function firstBySlug(notes: FieldNote[]): FieldNote[] {
  const sorted = [...notes].sort((a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id));
  const seen = new Set<string>();
  return sorted.filter((n) => (seen.has(n.slug) ? false : (seen.add(n.slug), true)));
}

/** Live notes, newest first. */
export function liveNotes(notes: FieldNote[], now: Date = new Date()): FieldNote[] {
  return firstBySlug(notes.filter((n) => isLive(n, now))).sort((a, b) => time(b) - time(a) || a.title.localeCompare(b.title));
}

/** Featured notes first (by Feature Block, then newest), then the rest as they came. */
export function featuredFirst(notes: FieldNote[]): FieldNote[] {
  const featured = notes
    .filter((n) => n.featured)
    .sort((a, b) => (a.featureBlock ?? Infinity) - (b.featureBlock ?? Infinity) || time(b) - time(a));
  return [...featured, ...notes.filter((n) => !n.featured)];
}

/** The live note at an address. */
export function findNote(notes: FieldNote[], slug: string, now: Date = new Date()): FieldNote | undefined {
  return liveNotes(notes, now).find((n) => n.slug === slug);
}

/** A tag's address segment. */
export const tagSlug = (name: string): string => slugify(name) || wordSlug(name) || "untitled";

/** A tag as its page knows it: its address and how many live notes carry it. */
export type FiledTag = Tag & { slug: string; count: number };

/** The tags on `notes`, each once by its address, alphabetical, counted. */
export function tags(notes: FieldNote[]): FiledTag[] {
  const out = new Map<string, FiledTag>();
  for (const t of notes.flatMap((n) => n.tags)) {
    const slug = tagSlug(t.name);
    const found = out.get(slug);
    out.set(slug, found ? { ...found, count: found.count + 1 } : { ...t, slug, count: 1 });
  }
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** The tag at an address and the notes that carry it, or undefined when none does. */
export function taggedWith(notes: FieldNote[], slug: string): { tag: FiledTag; notes: FieldNote[] } | undefined {
  const tag = tags(notes).find((t) => t.slug === slug);
  return tag ? { tag, notes: notes.filter((n) => n.tags.some((t) => tagSlug(t.name) === slug)) } : undefined;
}

/** A note's address on the site. */
export const noteUrl = (note: Pick<FieldNote, "slug">): string => `${FIELD_NOTES_PATH}/${note.slug}`;

/** A tag's address on the site. */
export const tagUrl = (slug: string): string => `${FIELD_NOTES_PATH}/tag/${slug}`;

/**
 * The site address for a Notion page ID, when that page is among `notes`:
 * what a page mention or a "link to page" block in a note becomes. Only a
 * live note should be linked to, so the caller hands in the live ones
 * (liveNotes); this does not check. Notion IDs
 * arrive with and without dashes, so both are compared without.
 */
export function urlForNotionId(notes: FieldNote[], id: string): string | undefined {
  const bare = undashedId(id);
  const note = notes.find((n) => undashedId(n.id) === bare);
  return note ? noteUrl(note) : undefined;
}

/** The notes either side of one, in `notes`' order (newest first): [newer, older]. */
export function neighbours(notes: FieldNote[], slug: string): [FieldNote | undefined, FieldNote | undefined] {
  const i = notes.findIndex((n) => n.slug === slug);
  if (i === -1) return [undefined, undefined];
  return [notes[i - 1], notes[i + 1]];
}

/** A Notion date as words: "4 November 2026". The day is the one written in
 *  Notion, time or no time, whatever zone the server or the reader is in. */
export function formatDate(iso: string, locale = "en-GB"): string {
  const at = new Date(/^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(0, 10)}T00:00:00Z` : iso);
  if (Number.isNaN(at.getTime())) return iso;
  return at.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** A Notion date as a machine-readable day or moment, for <time dateTime>. */
export function isoDate(iso: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? iso : at.toISOString();
}

/** Minutes to read `text` at 230 words a minute, never less than one. */
export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}
