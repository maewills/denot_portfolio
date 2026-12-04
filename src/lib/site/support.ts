/**
 * Sponsoring the work (src/app/sponsor, at /sponsor): a coffee, a monthly
 * sum, or a sponsor for one project. The page was /support until it was
 * renamed, so it would not read as a helpdesk; /support still leads here
 * (next.config.ts). Its slots, `data-support` and the support_clicked event
 * keep their first name, so Notion's rows and the reports carry on.
 *
 * - The ways to give are links to a tipping page: Buy Me a Coffee, Ko-fi and
 *   GitHub Sponsors. Each is offered once its address is in Notion: the Site
 *   Copy row `support.way.<id>`, ticked, its Text the words on the button and
 *   its Link the address (https, on that site). With none set, the page
 *   offers sponsorship alone.
 * - Sponsoring a project is a letter: a button per project opens an email to
 *   PERSON.email, its subject and first line filled in. It needs nothing set
 *   up, so it always works.
 *
 * The words are Site Copy slots (`support.*`, src/lib/copy/site-copy.ts).
 */
import type { IconName } from "@/components/SocialIcon";
import { PERSON } from "./person";

export const SPONSOR_PATH = "/sponsor";

/** The tipping pages the site can link to, in the order they are shown. */
export const WAYS = ["buymeacoffee", "kofi", "githubsponsors"] as const satisfies readonly IconName[];
export type Way = (typeof WAYS)[number];

/** The hosts each way's address must be on, so a slip in Notion never sends a
 *  supporter somewhere else. */
const HOSTS: Record<Way, readonly string[]> = {
  buymeacoffee: ["buymeacoffee.com", "www.buymeacoffee.com"],
  kofi: ["ko-fi.com", "www.ko-fi.com"],
  githubsponsors: ["github.com"],
};

/** A way's address, if it is a real https address on that way's own site. */
export function wayUrl(way: Way, raw: string): string | undefined {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || !HOSTS[way].includes(url.hostname)) return undefined;
    if (way === "githubsponsors" && !url.pathname.startsWith("/sponsors/")) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

/**
 * The work a sponsor can back, by its id in src/data/projects.ts: the free
 * and open things, made for the public good. Client work and Starboard
 * Manifest (sold as an app) are not on the list.
 */
export const SPONSORED = ["deadgoodclub", "sea-buddies", "how-to-puzzle-out-ai-writing", "mobilefreemondays", "repothem"] as const;

export const isSponsored = (id: string): boolean => (SPONSORED as readonly string[]).includes(id);

/** The email a sponsor writes, with its subject and first line filled in,
 *  and a blank line under it to go on from. */
export const sponsorMail = (subject: string, body: string): string =>
  `mailto:${PERSON.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${body}\n\n`)}`;
