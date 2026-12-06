/**
 * Where a file kept in Notion is right now: the address Notion gives for it,
 * which expires after an hour. The media route fetches from it
 * (src/app/media/[...parts]/route.ts), and a picture's size is read from it
 * (./media-dimensions.ts).
 *
 * Notion is asked once per page or block, not once per file: one answer
 * holds the address of every file the owner has, is shared by requests that
 * arrive together, and is kept for 50 minutes of Notion's hour and never
 * longer, nor past the minute before the soonest `expiry_time` in it.
 *
 * Server only: it asks Notion, and keeps the answer in Next's cache.
 */
import { revalidateTag, unstable_cache } from "next/cache";

import { retrieveBlock, retrievePage } from "@/lib/notion/client";
import { notionConfigured } from "@/lib/notion/config";
import { FILE_VERSION, fileVersion } from "@/lib/notion/properties";
import type { MediaRef } from "@/lib/notion/types";
import { FRESH_MS, stillFresh } from "./media";

type FileValue = { type?: string; file?: { url?: string; expiry_time?: string }; external?: { url?: string }; custom_emoji?: { url?: string } }

const fileUrl = (value: FileValue | null | undefined): string | undefined =>
  value?.type === "external" ? value.external?.url : value?.type === "custom_emoji" ? value.custom_emoji?.url : value?.file?.url;

/** Every file a page or block holds, by where it is held, and when the
 *  first of Notion's addresses among them expires (ms; none: no limit). */
type OwnerFiles = { cover?: string; icon?: string; file?: string; props?: Record<string, (string | undefined)[]>; until?: number }

/** The soonest of the files' `expiry_time`s, as Notion gives them. */
function soonest(values: (FileValue | null | undefined)[]): number | undefined {
  const times = values.map((v) => Date.parse(v?.type === "file" ? (v.file?.expiry_time ?? "") : "")).filter(Number.isFinite);
  return times.length ? Math.min(...times) : undefined;
}

/** Where a page's or a block's files are right now: one request to Notion. */
async function ownerFiles(owner: MediaRef["owner"], id: string): Promise<OwnerFiles> {
  if (owner === "block") {
    const block = (await retrieveBlock(id)) as { type?: string; [k: string]: unknown };
    const payload = block.type ? (block[block.type] as (FileValue & { icon?: FileValue | null }) | undefined) : undefined;
    // a callout's icon, and the block's own file
    return { icon: fileUrl(payload?.icon), file: fileUrl(payload), until: soonest([payload?.icon, payload]) };
  }
  const page = (await retrievePage(id)) as {
    cover?: FileValue | null
    icon?: FileValue | null
    properties?: Record<string, { files?: (FileValue & { name?: string })[] } | undefined>
  };
  const props: Record<string, (string | undefined)[]> = {};
  const all: (FileValue | null | undefined)[] = [page.cover, page.icon];
  for (const [name, value] of Object.entries(page.properties ?? {})) {
    if (value?.files?.length) {
      props[name] = value.files.map(fileUrl);
      all.push(...value.files);
    }
  }
  return { cover: fileUrl(page.cover), icon: fileUrl(page.icon), props, until: soonest(all) };
}

/** Requests to Notion that are under way, so the pictures of one page asked
 *  for together (a gallery) wait on one answer rather than each asking. */
const asking = new Map<string, Promise<OwnerFiles>>();

const ownerTag = (ref: MediaRef) => `media-owner:${ref.owner}:${ref.id}`;

/**
 * The owner's files, remembered across requests and instances. A failure is
 * not remembered: it throws, and is asked again.
 *
 * Next's cache hands back an answer past its time once more while it fetches
 * a new one behind, and an address past its expiry is refused. So each
 * answer carries when it was given, and one no longer `stillFresh` is not
 * used: Notion is asked there and then, and the kept one is let go, so the
 * next request keeps the new. `fresh` skips the kept answer outright:
 * "replace" also lets it go, which Next allows only outside a render (a route
 * handler); "now" leaves it, so a render may ask.
 */
function cachedOwnerFiles(ref: MediaRef, fresh?: Fresh): Promise<OwnerFiles> {
  // one answer for all of an owner's files, whatever each one's version
  const key = `${ref.owner}:${ref.id}${fresh ? ":fresh" : ""}`;
  let pending = asking.get(key);
  if (!pending) {
    // an answer asked for in this request is used whatever its expiry:
    // asking again would be told the same
    let asked = false;
    const ask = async () => {
      asked = true;
      return { at: Date.now(), files: await ownerFiles(ref.owner, ref.id) };
    };
    const now = async (forget: boolean) => {
      if (forget) revalidateTag(ownerTag(ref), { expire: 0 });
      return (await ask()).files;
    };
    pending = (
      fresh
        ? now(fresh === "replace")
        : unstable_cache(ask, ["media-owner-v4", ref.owner, ref.id], { revalidate: FRESH_MS / 1000, tags: [ownerTag(ref)] })().then((kept) =>
            asked || stillFresh(kept.at, kept.files.until) ? kept.files : now(true),
          )
    ).finally(() => asking.delete(key));
    asking.set(key, pending);
  }
  return pending;
}

/** The file a reference names among its owner's. */
function fileIn(files: OwnerFiles, ref: MediaRef): string | undefined {
  if (ref.field === "icon") return files.icon;
  if (ref.owner === "block") return files.file;
  if (ref.field === "cover") return files.cover;
  if (ref.field === "prop" && ref.prop) return files.props?.[ref.prop]?.[ref.index ?? 0];
  return undefined;
}

/** How fresh an address must be: as Notion says it this moment, letting the
 *  kept answer go ("replace", route handlers only) or leaving it ("now",
 *  safe in a render). Kept inside this module: which one a caller may use
 *  is in the name of the function it calls. */
type Fresh = "now" | "replace"

async function upstream(ref: MediaRef, fresh?: Fresh): Promise<string | undefined> {
  if (ref.external) return ref.external;
  if (!notionConfigured()) return undefined;
  const url = fileIn(await cachedOwnerFiles(ref, fresh), ref);
  if (fresh) return url;
  // not in the kept answer at all (a cover given to a page that had none, a
  // fourth file added to a property), or there as another version
  const stale = !url || (FILE_VERSION.test(ref.v) && fileVersion(url, "") !== ref.v);
  return stale ? fileIn(await cachedOwnerFiles(ref, "replace"), ref) : url;
}

/**
 * Where the file is right now, for a route handler: the kept answer when it
 * still holds the file, else Notion's afresh, which then replaces it. Next
 * allows the replacing only outside a render, so a render calls
 * `currentUpstream` instead. `replace` asks Notion afresh whatever is kept (a
 * host refused the kept address).
 *
 * The kept answer is the owner's, for all its files, and an address names its
 * own file's version (fileVersion). So a file replaced since the answer was
 * kept (a new cover, uploaded a minute ago) is told apart by its version, and
 * a file added since is not in it at all. Either way Notion is asked as it is
 * now, once: the new address is never answered with the old picture, which
 * every cache would then keep for a year, nor refused for the 50 minutes the
 * kept answer has left.
 */
export const upstreamForRoute = (ref: MediaRef, { replace = false }: { replace?: boolean } = {}): Promise<string | undefined> =>
  upstream(ref, replace ? "replace" : undefined);

/** Where the file is right now, as Notion says this moment, for a render:
 *  the kept answer is neither used nor let go. */
export const currentUpstream = (ref: MediaRef): Promise<string | undefined> => upstream(ref, "now");
