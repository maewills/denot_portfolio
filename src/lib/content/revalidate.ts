/**
 * Clearing the site's Notion cache, for the two routes Notion can call
 * (src/app/api/notion-webhook, src/app/api/revalidate). Immediate expiry
 * (`expire: 0`), not stale-while-revalidate: the next reader gets what Notion
 * has now, which is the point of being told.
 */
import { revalidatePath, revalidateTag } from "next/cache";

import { BODIES_TAG, noteTag, SITE_TAG } from "@/lib/content/store";

const NOW = { expire: 0 };

/**
 * Notion has changed. The rows (notes, people, every Site Copy slot) are read
 * again (a new last-edited time gives an edited note's body a new cache key of
 * its own); with `noteId`, that note's body is cleared too, which catches a
 * second edit inside the same minute; with `allBodies`, every body is. Then
 * every page is drawn afresh, the feed and the sitemap included: a Site Copy
 * row can change words anywhere.
 */
export function refreshSite({ noteId, allBodies = false }: { noteId?: string; allBodies?: boolean } = {}): void {
  revalidateTag(SITE_TAG, NOW);
  if (noteId) revalidateTag(noteTag(noteId), NOW);
  if (allBodies) revalidateTag(BODIES_TAG, NOW);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}

