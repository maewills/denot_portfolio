/**
 * The top nav's links, and where each points from the page it is drawn on.
 *
 * Work, About and Field Notes are pages of their own (the CV is reached from
 * About, Work and the footer). The home page's
 * sections are linked by their hash (#intro), which only
 * finds them on the home page. Drawn on any other page (Field Notes), the
 * same links lead back to the home page's sections (/#intro). On the home
 * page they stay exactly the bare hashes they always were.
 */
import type { SlotKey } from "@/lib/copy/words";

/** A link: where it goes, and the Site Copy slot its words come from. */
export type NavLink = { href: string; slot: SlotKey };

export const NAV_LINKS: readonly NavLink[] = [
  { href: "#intro", slot: "nav.links.intro" },
  { href: "/work", slot: "nav.links.work" },
  { href: "/about", slot: "nav.links.about" },
  { href: "/field-notes", slot: "nav.links.fieldNotes" },
];

/** A link's address from the page at `pathname`. */
export function navHref(pathname: string | null | undefined, href: string): string {
  if (!href.startsWith("#")) return href;
  return !pathname || pathname === "/" ? href : `/${href}`;
}

/** Whether a link is the section of the site the reader is in. */
export function isCurrent(pathname: string | null | undefined, href: string): boolean {
  if (!pathname || href.startsWith("#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}
