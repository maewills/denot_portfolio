import { getSiteContent } from "@/lib/content/store";
import { liveNotes, noteUrl } from "@/lib/field-notes/select";
import { llmsText } from "@/lib/seo/llms";
import { filedUnder } from "@/lib/pages/work-words";

/** The words and the notes change from Notion, so the file is drawn again within the minute. */
export const revalidate = 60;

export async function GET() {
  const { copy, notes, workWords, links, artOff } = await getSiteContent();
  const listed = liveNotes(notes)
    .slice(0, 20)
    .map((note) => ({ title: note.title, path: noteUrl(note), description: note.description || undefined }));
  return new Response(llmsText(copy, listed, filedUnder(workWords, copy), links, artOff), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
