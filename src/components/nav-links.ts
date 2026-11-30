/**
 * The top nav's links, and where each points from the page it is drawn on.
 *
 * Work, About, CV and Field Notes are pages of their own. The home page's
 * sections are linked by their hash (#intro), which only
 * finds them on the home page. Drawn on any other page (Field Notes), the
 * same links lead back to the home page's sections (/#intro). On the home
 * page they stay exactly the bare hashes they always were.
 */
export type NavLink = { href: string; label: string };

export const NAV_LINKS: readonly NavLink[] = [
  { href: "#intro", label: "Intro" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/cv", label: "CV" },
  { href: "/field-notes", label: "Field Notes" },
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
