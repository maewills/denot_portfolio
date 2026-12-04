/**
 * Sponsoring the work (src/app/sponsor, at /sponsor): a coffee, a monthly
 * sum, a sponsor for REPO THEM, or joining in with The Dead Good Club and
 * Mobile Free Mondays. The page was /support until it was
 * renamed, so it would not read as a helpdesk; /support still leads here
 * (next.config.ts). Its slots, `data-support` and the support_clicked event
 * keep their first name, so Notion's rows and the reports carry on.
 *
 * - The ways to give are links to a tipping page: Ko-fi and GitHub Sponsors
 *   (Buy Me a Coffee was dropped: Ko-fi covers a coffee). Each is offered
 *   once its address is in Notion: the Site Copy row `support.way.<id>`,
 *   ticked, its Text the words on the button and its Link the address
 *   (https, on that site). With none set, the page
 *   offers sponsorship alone.
 * - Ko-fi's button opens Ko-fi's own panel in a popup over the page, made
 *   from the Ko-fi address (src/components/KofiPopup.tsx). Nothing loads
 *   from Ko-fi until the visitor presses it (this site's browser contacts
 *   nobody else unasked: src/lib/field-notes/media.ts).
 * - Sponsoring a project is through GitHub Sponsors: REPO THEM, the one
 *   project open to sponsors, has a button straight there. No button opens
 *   an email.
 * - Getting involved: the projects that run on people joining in. Each has
 *   its own page for it (INVOLVED), which its Site Copy row's Link can move,
 *   on the same site only.
 * - A case study's "Sponsor this project" (with the GitHub Sponsors mark) goes
 *   to the same GitHub Sponsors page.
 *
 * The words are Site Copy slots (`support.*`, src/lib/copy/site-copy.ts).
 */
import type { IconName } from "@/components/SocialIcon";

export const SPONSOR_PATH = "/sponsor";

/** The tipping pages the site can link to, in the order they are shown. */
export const WAYS = ["kofi", "githubsponsors"] as const satisfies readonly IconName[];
export type Way = (typeof WAYS)[number];

/** The hosts each way's address must be on, so a slip in Notion never sends a
 *  supporter somewhere else. */
const HOSTS: Record<Way, readonly string[]> = {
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

/** Megan's GitHub Sponsors page, where a sponsor backs REPO THEM. */
export const GITHUB_SPONSORS = "https://github.com/sponsors/maewills";

/** The GitHub Sponsors page: its Site Copy row's Link when that is a good
 *  address, otherwise GITHUB_SPONSORS, so the sponsor button always works. */
export function githubSponsorsUrl(links: Record<string, string> | undefined): string {
  return wayUrl("githubsponsors", links?.["support.way.githubsponsors"] ?? "") ?? GITHUB_SPONSORS;
}

/** Ko-fi's own panel for giving (its embed, without the feed of posts), for
 *  the Ko-fi page at `kofiUrl` (https://ko-fi.com/<name>): what the Ko-fi
 *  button's popup shows. */
export function kofiPanelUrl(kofiUrl: string): string | undefined {
  const url = wayUrl("kofi", kofiUrl);
  const name = url ? new URL(url).pathname.split("/").filter(Boolean)[0] : undefined;
  if (!name || !/^[A-Za-z0-9_-]{1,64}$/.test(name)) return undefined;
  return `https://ko-fi.com/${name}/?hidefeed=true&widget=true&embed=true&preview=true`;
}

/**
 * The work a sponsor can back, by its id in src/data/projects.ts. REPO THEM,
 * free and open source, is the one open to sponsors now.
 */
export const SPONSORED = ["repothem"] as const;

/**
 * The projects that run on people joining in, by id, and the page for it on
 * the project's own site: The Dead Good Club's memberships (join, or give),
 * and the Mobile Free Mondays pledge. The words on each button are the Site
 * Copy slot `support.involved.<id>`.
 */
export const INVOLVED = [
  { id: "deadgoodclub", url: "https://deadgoodclub.com/memberships" },
  { id: "mobilefreemondays", url: "https://www.mobilefreemondays.com/pledge" },
] as const;
export type Involved = (typeof INVOLVED)[number]["id"];

const bareHost = (host: string) => host.replace(/^www\./, "");

/** Where a project's "get involved" button goes: its Site Copy row's Link
 *  when that is https on the project's own site, otherwise the page above. */
export function involvedUrl(id: Involved, links: Record<string, string> | undefined): string {
  const fallback = INVOLVED.find((item) => item.id === id)!.url;
  try {
    const url = new URL((links?.[`support.involved.${id}`] ?? "").trim());
    if (url.protocol === "https:" && bareHost(url.hostname) === bareHost(new URL(fallback).hostname)) return url.toString();
  } catch {
    // no Link, or not an address
  }
  return fallback;
}

export const isInvolved = (id: string): id is Involved => INVOLVED.some((item) => item.id === id);

export const isSponsored = (id: string): boolean => (SPONSORED as readonly string[]).includes(id);

