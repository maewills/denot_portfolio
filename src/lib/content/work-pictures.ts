/**
 * The pictures of the work set in Notion, as addresses on this site: what
 * the pages hand the book, the case studies and the Work page (src/lib/site/shots.ts
 * says which picture wins a frame).
 *
 * Two places in Notion can hold one, the first winning:
 *
 *  - the work's own row (Kind = Work, its Slug the work's id): its Desktop
 *    Image for the computer's frame, its Mobile Image for the phone's;
 *  - the Image of the frame's Site Copy row: `book.project.<id>.shot.desktop`
 *    or `.phone` for a case study, `portfolio.entry.<slug>.shot.desktop` or
 *    `.phone` for other work.
 *
 * Every address is signed for the media route (src/lib/media/media.ts),
 * so this runs on the server; what it returns is plain strings, which the
 * book (a client component) is handed.
 */
import type { SiteContent } from "@/lib/content/store";
import { mediaUrl } from "@/lib/media/media";
import type { MediaRef } from "@/lib/notion/types";
import { DEVICES, type Device, type WorkShots } from "@/lib/site/shots";
import { entryPrefix } from "@/lib/copy/portfolio";
import { projectPrefix } from "@/lib/copy/projects";

/** A frame's Site Copy row, as projectKey and entryKey write it (a case
 *  study's `book.project.<id>.shot.<device>`, other work's
 *  `portfolio.entry.<slug>.shot.<device>`): the work's id and screen. */
function shotSlotOf(key: string): { id: string; device: Device } | undefined {
  const device = DEVICES.find((each) => key.endsWith(`.shot.${each}`));
  if (!device) return undefined;
  const work = key.slice(0, -`.shot.${device}`.length);
  for (const prefix of [projectPrefix(""), entryPrefix("")]) {
    const id = work.startsWith(prefix) ? work.slice(prefix.length) : "";
    if (id && !id.includes(".")) return { id, device };
  }
  return undefined;
}

/** Every picture of the work set in Notion, by the work's id and screen. */
export function workShots({ workPictures, pictures }: Pick<SiteContent, "workPictures" | "pictures">): WorkShots {
  const found = new Map<string, Partial<Record<Device, MediaRef>>>();
  const put = (id: string, device: Device, ref: MediaRef | undefined) => {
    if (!ref) return;
    const frames = found.get(id) ?? {};
    // the first found wins: the work's own row is read first
    frames[device] ??= ref;
    found.set(id, frames);
  };
  for (const [id, row] of Object.entries(workPictures)) for (const device of DEVICES) put(id, device, row[device]);
  for (const [key, ref] of Object.entries(pictures)) {
    const slot = shotSlotOf(key);
    if (slot) put(slot.id, slot.device, ref);
  }
  const out: WorkShots = {};
  for (const [id, frames] of found) {
    out[id] = {};
    for (const device of DEVICES) {
      const ref = frames[device];
      // the work's id and screen name the file when Notion gives it no name of its own
      if (ref) out[id][device] = mediaUrl(ref, `${id}-${device}`);
    }
  }
  return out;
}
