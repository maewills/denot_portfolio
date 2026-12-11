import { ImageResponse } from "next/og";

import { SHARE_CARD_SIZE, ShareCard, headlineSizeFor } from "@/components/ShareCard";
import { getSiteContent } from "@/lib/content/store";
import { copyReader } from "@/lib/copy/slots";
import { findNote, formatDate, liveNotes, noteDate } from "@/lib/field-notes/select";
import { noteAuthor } from "@/lib/site/author";
import { decodedOrRaw } from "@/lib/site-url";

/**
 * A Field Note's own share card, for a note with no cover and no Field Notes
 * picture in Notion (notePicture, ../page.tsx): its title, who wrote it and
 * when, on the site's paper, as Megan's card is drawn
 * (src/app/opengraph-image/route.tsx). A link to a note never shares bare, and
 * a note by a guest is not shared under Megan's card.
 *
 * Only a live note has one: a note not yet published answers 404, so its
 * title is not out before it is.
 */
export const revalidate = 60;
/** A note published after the build is drawn when its card is first asked for. */
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { notes } = await getSiteContent();
  return liveNotes(notes).map((note) => ({ slug: note.slug }));
}

export async function GET(_request: Request, { params }: Props) {
  const content = await getSiteContent();
  const t = copyReader(content.copy);
  const note = findNote(content.notes, decodedOrRaw((await params).slug));
  if (!note) return new Response("Not found", { status: 404 });
  // the Person the note's Author names, as the note's page credits them
  const byline = noteAuthor(note.author, content.people, t("field-notes.note.author"))?.name ?? (note.author || t("field-notes.note.author"));
  return new ImageResponse(
    <ShareCard
      kicker={`${t("field-notes.name")} · ${t("meta.site.name")}`}
      headline={note.title}
      headlineSize={headlineSizeFor(note.title)}
      subline={byline}
      footLeft={formatDate(noteDate(note))}
      footRight={t("links.ui.home")}
    />,
    SHARE_CARD_SIZE,
  );
}
