import type { Metadata } from "next";

import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { JsonLd } from "@/components/JsonLd";
import { NoteShelf } from "@/components/field-notes/NoteShelf";
import { TagRow } from "@/components/field-notes/TagRow";
import { getSiteContent } from "@/lib/content/store";
import { drawnPicture, pagePicture, xCard } from "@/lib/seo/metadata";
import { blogJsonLd, fieldNotesT } from "@/lib/field-notes/meta";
import { featuredFirst, liveNotes, tags } from "@/lib/field-notes/select";
import { OG_LOCALE } from "@/lib/site-url";

/** Notion is read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  const t = fieldNotesT(content);
  // Field Notes' own picture from Notion, else the site's, else the card drawn from her name
  const picture = pagePicture(content, "meta.field-notes.image") ?? drawnPicture(content.copy);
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
      locale: OG_LOCALE,
      images: [picture],
    },
    ...xCard(picture, { title: t("meta.field-notes.title"), description: t("field-notes.intro") }),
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
        <p className="section-label" data-enter="">
          {t("field-notes.name")}
        </p>
        <h1 className="text-display page-title" data-enter="">
          {t("field-notes.name")}
        </h1>
        <p className="page-intro" data-enter="">
          {t("field-notes.intro")}
        </p>
        <div className="fn-header-foot" data-enter="">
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
