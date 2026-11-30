import { liveNotes, noteUrl } from "@/lib/field-notes/select";
import { getFieldNotes } from "@/lib/field-notes/store";
import { llmsText } from "@/lib/site/llms";

/** Field Notes changes from Notion, so the file is drawn again within the minute. */
export const revalidate = 60;

export async function GET() {
  const notes = liveNotes((await getFieldNotes()).notes)
    .slice(0, 20)
    .map((note) => ({ title: note.title, path: noteUrl(note), description: note.description || undefined }));
  return new Response(llmsText(notes), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
