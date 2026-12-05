import type { Metadata } from "next";
import Link from "next/link";

import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { NoteShelf } from "@/components/field-notes/NoteShelf";
import { TagRow } from "@/components/field-notes/TagRow";
import { fillIn } from "@/lib/copy/reader";
import { noSuchPage } from "@/lib/content/missing";
import { getSiteContent } from "@/lib/content/store";
import { ownXCard, pagePicture } from "@/lib/seo/metadata";
import { fieldNotesT } from "@/lib/field-notes/meta";
import { liveNotes, taggedWith, tags, tagUrl } from "@/lib/field-notes/select";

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
  const { notes } = await getSiteContent();
  return tags(liveNotes(notes)).map((tag) => ({ tag: tag.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const content = await getSiteContent();
  const t = fieldNotesT(content);
  const found = taggedWith(liveNotes(content.notes), await tagOf(props));
  if (!found) return { title: t("meta.field-notes.title"), robots: { index: false } };
  const title = fillIn(t("meta.field-notes.tag.title"), { tag: found.tag.name });
  const description = fillIn(t("meta.field-notes.tag.description"), { tag: found.tag.name });
  const picture = pagePicture(content, "meta.field-notes.image");
  return {
    title,
    description,
    alternates: { canonical: tagUrl(found.tag.slug) },
    openGraph: { title, description, type: "website", url: tagUrl(found.tag.slug), siteName: t("meta.site.name"), locale: "en_US", ...(picture ? { images: [picture] } : {}) },
    ...ownXCard(content, "meta.field-notes.image", { title, description }),
  };
}

export default async function FieldNotesTagPage(props: Props) {
  const content = await getSiteContent();
  const t = fieldNotesT(content);
  const live = liveNotes(content.notes);
  const found = taggedWith(live, await tagOf(props));
  if (!found) noSuchPage(content);
  return (
    <FieldNotesFrame name={t("field-notes.name")}>
      <header className="container fn-header">
        <Link href="/field-notes" className="fn-back" data-fn-reveal="">
          {`← ${t("field-notes.back")}`}
        </Link>
        <p className="section-label" data-fn-reveal="">
          {t("field-notes.tag.label")}
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          {found.tag.name}
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {fillIn(t(found.notes.length === 1 ? "field-notes.tag.count.one" : "field-notes.tag.count.other"), { count: found.notes.length, tag: found.tag.name })}
        </p>
        <div className="fn-header-foot" data-fn-reveal="">
          <TagRow tags={tags(live)} current={found.tag.slug} t={t} />
        </div>
      </header>
      <section className="container fn-shelf-wrap" aria-label={fillIn(t("field-notes.tag.shelf"), { tag: found.tag.name })}>
        <NoteShelf notes={found.notes} empty={t("field-notes.empty")} featureFirst={false} t={t} />
      </section>
    </FieldNotesFrame>
  );
}
