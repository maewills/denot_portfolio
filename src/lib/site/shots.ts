/**
 * A piece of work's pictures, as every page that shows it draws them: one in
 * a computer's frame and one in a phone's, in the book on the home page, in
 * its case study and on the Work page.
 *
 * Each frame's picture is, first to last:
 *
 *  1. the one uploaded to the work's row in Notion (Kind = Work, its Slug
 *     the work's id), in Desktop Image or Mobile Image;
 *  2. the one uploaded to the Image of the frame's Site Copy row
 *     (`book.project.<id>.shot.desktop`, `portfolio.entry.<slug>.shot.phone`…),
 *     the way pictures were first set from Notion;
 *  3. the file the code names (src/lib/site/projects.ts, src/lib/site/portfolio.ts).
 *
 * Whichever it is, that Site Copy row's Text is what the picture shows, for
 * people who can't see it. src/lib/content/work-pictures.ts turns Notion's into
 * addresses on this site.
 *
 * Imports nothing that reaches the server alone: the book is a client
 * component.
 */
import type { ProjectShot } from "@/lib/site/project-types";

/** The two screens every piece of work is shown on. */
export const DEVICES = ["desktop", "phone"] as const;
export type Device = (typeof DEVICES)[number];

/** A piece of work's pictures, by screen. */
export type Shots = Partial<Record<Device, ProjectShot>>;

/** The pictures uploaded in Notion, by the work's id and then its screen:
 *  each one's address on this site (src/lib/content/work-pictures.ts). */
export type WorkShots = Record<string, Partial<Record<Device, string>>>;

/** The alt text of a screen's picture that the code has no file for: a
 *  picture uploaded in Notion, described until its row says more. */
export const shotAlt = (name: string, device: Device): string => `${name}, on ${device === "desktop" ? "a computer" : "a phone"}`;

/**
 * The pictures a piece of work is drawn with: Notion's where one was uploaded,
 * else the code's file, each described by `alt` (its Site Copy slot). None at
 * all is undefined, so the frames say the pictures are coming.
 *
 * A picture from Notion has no size the page knows: its frame is cut to fit
 * whatever comes, and the media route sends it at the width it is shown
 * (ProductShot.tsx).
 */
export function shotsFor(own: Shots | undefined, uploaded: Partial<Record<Device, string>> | undefined, alt: (device: Device) => string): Shots | undefined {
  const out: Shots = {};
  for (const device of DEVICES) {
    const src = uploaded?.[device];
    const file = own?.[device];
    if (src) out[device] = { src, alt: alt(device), width: 0, height: 0, remote: true };
    else if (file) out[device] = { ...file, alt: alt(device) };
  }
  return out.desktop || out.phone ? out : undefined;
}
