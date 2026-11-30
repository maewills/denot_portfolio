import { rssFeed } from "@/lib/field-notes/feed";
import { DEFAULT_AUTHOR, FIELD_NOTES_TITLE } from "@/lib/field-notes/meta";
import { liveNotes } from "@/lib/field-notes/select";
import { getFieldNotes } from "@/lib/field-notes/store";
import { SITE_URL } from "@/lib/notion/config";

/** Notion is read at most once a minute (src/lib/field-notes/store.ts). */
export const revalidate = 60;

/** /field-notes/rss.xml: the newest fifty notes. */
export async function GET() {
  const { notes, copy } = await getFieldNotes();
  const xml = rssFeed({
    title: `${FIELD_NOTES_TITLE} — Denot`,
    description: copy.intro,
    siteUrl: SITE_URL,
    author: DEFAULT_AUTHOR,
    notes: liveNotes(notes).slice(0, 50),
  });
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=86400",
    },
  });
}
