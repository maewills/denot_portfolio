import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { NoteShelf } from "@/components/field-notes/NoteShelf";
import { TagRow } from "@/components/field-notes/TagRow";
import { FIELD_NOTES_TITLE } from "@/lib/field-notes/meta";
import { liveNotes, taggedWith, tags, tagUrl } from "@/lib/field-notes/select";
import { getFieldNotes } from "@/lib/field-notes/store";
import { SHARE_IMAGE } from "@/lib/site/meta";

export const revalidate = 60;
export const dynamicParams = true;

type Props = { params: Promise<{ tag: string }> };

const tagOf = async ({ params }: Props) => {
  const { tag } = await params;
  try {
    return decodeURIComponent(tag);
  } catch {
    return tag;
  }
};

export async function generateStaticParams() {
  const { notes } = await getFieldNotes();
  return tags(liveNotes(notes)).map((t) => ({ tag: t.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { notes } = await getFieldNotes();
  const found = taggedWith(liveNotes(notes), await tagOf(props));
  if (!found) return { title: `${FIELD_NOTES_TITLE} — Denot`, robots: { index: false } };
  const title = `${found.tag.name} — ${FIELD_NOTES_TITLE} — Denot`;
  const description = `Field notes tagged ${found.tag.name}.`;
  return {
    title,
    description,
    alternates: { canonical: tagUrl(found.tag.slug) },
    openGraph: { title, description, type: "website", url: tagUrl(found.tag.slug), siteName: "Denot",
      images: [SHARE_IMAGE], locale: "en_US" },
  };
}

export default async function FieldNotesTagPage(props: Props) {
  const { notes, copy } = await getFieldNotes();
  const live = liveNotes(notes);
  const found = taggedWith(live, await tagOf(props));
  if (!found) notFound();
  return (
    <FieldNotesFrame>
      <header className="container fn-header">
        <Link href="/field-notes" className="fn-back" data-fn-reveal="">
          ← Field Notes
        </Link>
        <p className="section-label" data-fn-reveal="">
          ✦ Tagged ✦
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          {found.tag.name}
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {found.notes.length} {found.notes.length === 1 ? "note" : "notes"} filed under {found.tag.name}.
        </p>
        <div className="fn-header-foot" data-fn-reveal="">
          <TagRow tags={tags(live)} current={found.tag.slug} />
        </div>
      </header>
      <section className="container fn-shelf-wrap" aria-label={`Notes tagged ${found.tag.name}`}>
        <NoteShelf notes={found.notes} empty={copy.empty} featureFirst={false} />
      </section>
    </FieldNotesFrame>
  );
}
