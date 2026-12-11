import type { Metadata } from "next";
import Link from "next/link";

import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { NotionBody } from "@/components/field-notes/blocks/NotionBlocks";
import { Signoff } from "@/components/field-notes/Signoff";
import { blockLabels, makeContext } from "@/components/field-notes/blocks/context";
import { getSiteContent } from "@/lib/content/store";
import { withPictureSizes } from "@/lib/content/note-pictures";
import { fillIn } from "@/lib/copy/reader";
import { fieldNotesT } from "@/lib/field-notes/meta";
import { tagClass } from "@/lib/field-notes/notion-colors";
import { formatDate, isoDate, readingMinutes } from "@/lib/field-notes/select";
import { SAMPLE, sampleBlocks } from "@/lib/field-notes/style-sample";
import { blocksText } from "@/lib/notion/blocks";

/**
 * A sample note with every block and text style (src/lib/field-notes/style-sample.ts),
 * for looking at the design in one place. Unlisted: no page links here, and
 * search engines are told to leave it alone.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function StyleSamplePage() {
  const t = fieldNotesT(await getSiteContent());
  const blocks = await withPictureSizes(await sampleBlocks());
  const ctx = makeContext(blocks, () => undefined, blockLabels(t));
  const minutes = readingMinutes(blocksText(blocks));

  return (
    <FieldNotesFrame name={t("field-notes.name")} date={SAMPLE.date.split("-").reverse().map((part, i) => (i === 2 ? part.slice(2) : part)).join("·")}>
      <article className="fn-article-page">
        <header className="container fn-article">
          <Link href="/field-notes" className="fn-back" data-enter="">
            {`← ${t("field-notes.back")}`}
          </Link>
          <p className="section-label" data-enter="">
            {SAMPLE.category}
          </p>
          <h1 className="text-display fn-article-title" data-enter="">
            {SAMPLE.title}
          </h1>
          <p className="fn-standfirst" data-enter="">
            {SAMPLE.description}
          </p>
          <p className="fn-article-meta" data-enter="">
            <span className="seal-dot" aria-hidden="true" />
            <time dateTime={isoDate(SAMPLE.date)}>{formatDate(SAMPLE.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{fillIn(t("field-notes.note.minutes"), { minutes })}</span>
          </p>
          <ul className="fn-article-tags" aria-label={t("field-notes.tags.label")} data-enter="">
            {SAMPLE.tags.map((tag) => (
              <li key={tag.name}>
                <span className={`fn-tag ${tagClass(tag.color)}`}>{tag.name}</span>
              </li>
            ))}
          </ul>
        </header>

        <div className="container fn-article">
          <NotionBody blocks={blocks} ctx={ctx} font="default" />

          <Signoff mark={t("field-notes.note.sigil")} />
        </div>
      </article>
    </FieldNotesFrame>
  );
}
