import { rssFeed } from "@/lib/field-notes/feed";
import { getSiteContent } from "@/lib/content/store";
import { fieldNotesT } from "@/lib/field-notes/meta";
import { liveNotes } from "@/lib/field-notes/select";
import { SITE_URL } from "@/lib/notion/config";

/** Notion is read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

/** /field-notes/rss.xml: the newest fifty notes. */
export async function GET() {
  const content = await getSiteContent();
  const t = fieldNotesT(content);
  const xml = rssFeed({
    title: t("meta.field-notes.title"),
    description: t("field-notes.intro"),
    siteUrl: SITE_URL,
    author: t("field-notes.note.author"),
    notes: liveNotes(content.notes).slice(0, 50),
  });
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=86400",
    },
  });
}
