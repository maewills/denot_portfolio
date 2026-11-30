import type { Metadata } from "next";

import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { NoteShelf } from "@/components/field-notes/NoteShelf";
import { TagRow } from "@/components/field-notes/TagRow";
import { getSiteContent } from "@/lib/content/store";
import { ownXCard, pagePicture } from "@/lib/copy/metadata";
import { blogJsonLd, fieldNotesT } from "@/lib/field-notes/meta";
import { featuredFirst, liveNotes, tags } from "@/lib/field-notes/select";

/** Notion is read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  const t = fieldNotesT(content);
  const picture = pagePicture(content, "meta.field-notes.image");
  return {
    title: t("meta.field-notes.title"),
    description: t("field-notes.intro"),
    alternates: {
      canonical: "/field-notes",
      types: { "application/rss+xml": [{ url: "/field-notes/rss.xml", title: t("meta.field-notes.title") }] },
    },
    openGraph: {
      title: t("meta.field-notes.title"),
      description: t("field-notes.intro"),
      type: "website",
      url: "/field-notes",
      siteName: t("meta.site.name"),
      locale: "en_US",
      ...(picture ? { images: [picture] } : {}),
    },
    ...ownXCard(content, "meta.field-notes.image", { title: t("meta.field-notes.title"), description: t("field-notes.intro") }),
  };
}

export default async function FieldNotesPage() {
  const content = await getSiteContent();
  const { notes } = content;
  const t = fieldNotesT(content);
  const live = liveNotes(notes);
  const shelf = featuredFirst(live);
  return (
    <FieldNotesFrame name={t("field-notes.name")}>
      <header className="container fn-header">
        <p className="section-label" data-fn-reveal="">
          {t("field-notes.name")}
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          {t("field-notes.name")}
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {t("field-notes.intro")}
        </p>
        <div className="fn-header-foot" data-fn-reveal="">
          <TagRow tags={tags(live)} t={t} />
          <a href="/field-notes/rss.xml" className="fn-rss">
            {t("field-notes.rss")}
          </a>
        </div>
      </header>
      <section className="container fn-shelf-wrap" aria-label={t("field-notes.shelf.label")}>
        <NoteShelf notes={shelf} empty={t("field-notes.empty")} t={t} />
      </section>
      <JsonLd data={blogJsonLd(live, t("field-notes.intro"), t)} />
    </FieldNotesFrame>
  );
}
