import type { Metadata } from "next";

import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { SHARE_IMAGE } from "@/lib/site/meta";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { NoteShelf } from "@/components/field-notes/NoteShelf";
import { TagRow } from "@/components/field-notes/TagRow";
import { blogJsonLd, FIELD_NOTES_TITLE } from "@/lib/field-notes/meta";
import { featuredFirst, liveNotes, tags } from "@/lib/field-notes/select";
import { DEFAULT_COPY, getFieldNotes } from "@/lib/field-notes/store";

/** Notion is read at most once a minute (src/lib/field-notes/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { copy } = await getFieldNotes();
  return {
    title: `${FIELD_NOTES_TITLE} — Denot`,
    description: copy.intro || DEFAULT_COPY.intro,
    alternates: {
      canonical: "/field-notes",
      types: { "application/rss+xml": [{ url: "/field-notes/rss.xml", title: `${FIELD_NOTES_TITLE} — Denot` }] },
    },
    openGraph: {
      title: `${FIELD_NOTES_TITLE} — Denot`,
      description: copy.intro || DEFAULT_COPY.intro,
      type: "website",
      url: "/field-notes",
      siteName: "Denot",
      images: [SHARE_IMAGE],
      locale: "en_US",
    },
  };
}

export default async function FieldNotesPage() {
  const { notes, copy } = await getFieldNotes();
  const live = liveNotes(notes);
  const shelf = featuredFirst(live);
  return (
    <FieldNotesFrame>
      <header className="container fn-header">
        <p className="section-label" data-fn-reveal="">
          ✦ Field Notes ✦
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          Field Notes
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {copy.intro}
        </p>
        <div className="fn-header-foot" data-fn-reveal="">
          <TagRow tags={tags(live)} />
          <a href="/field-notes/rss.xml" className="fn-rss">
            RSS
          </a>
        </div>
      </header>
      <section className="container fn-shelf-wrap" aria-label="Notes">
        <NoteShelf notes={shelf} empty={copy.empty} />
      </section>
      <JsonLd data={blogJsonLd(live, copy.intro)} />
    </FieldNotesFrame>
  );
}
