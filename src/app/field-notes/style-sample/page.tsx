import type { Metadata } from "next";
import Link from "next/link";

import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { NotionBody } from "@/components/field-notes/NotionBlocks";
import { Handwritten } from "@/components/ornaments/Handwritten";
import { blockLabels, makeContext } from "@/components/field-notes/context";
import { getSiteContent } from "@/lib/content/store";
import { fillIn } from "@/lib/copy/words";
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
  const blocks = await sampleBlocks();
  const ctx = makeContext(blocks, () => undefined, blockLabels(t));
  const minutes = readingMinutes(blocksText(blocks));

  return (
    <FieldNotesFrame name={t("field-notes.name")} date={SAMPLE.date.split("-").reverse().map((part, i) => (i === 2 ? part.slice(2) : part)).join("·")}>
      <article className="fn-article-page">
        <header className="container fn-article">
          <Link href="/field-notes" className="fn-back" data-fn-reveal="">
            {`← ${t("field-notes.back")}`}
          </Link>
          <p className="section-label" data-fn-reveal="">
            {SAMPLE.category}
          </p>
          <h1 className="text-display fn-article-title" data-fn-reveal="">
            {SAMPLE.title}
          </h1>
          <p className="fn-standfirst" data-fn-reveal="">
            {SAMPLE.description}
          </p>
          <p className="fn-article-meta" data-fn-reveal="">
            <span className="seal-dot" aria-hidden="true" />
            <time dateTime={isoDate(SAMPLE.date)}>{formatDate(SAMPLE.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{fillIn(t("field-notes.note.minutes"), { minutes })}</span>
          </p>
          <ul className="fn-article-tags" aria-label={t("field-notes.tags.label")} data-fn-reveal="">
            {SAMPLE.tags.map((tag) => (
              <li key={tag.name}>
                <span className={`fn-tag ${tagClass(tag.color)}`}>{tag.name}</span>
              </li>
            ))}
          </ul>
        </header>

        <div className="container fn-article">
          <NotionBody blocks={blocks} ctx={ctx} font="default" />

          <div className="fn-signoff" aria-hidden="true">
            <span className="fn-signoff-line" />
            <Handwritten text={t("field-notes.note.sigil")} className="fn-signoff-mark" />
            <span className="fn-signoff-line" />
          </div>
        </div>
      </article>
    </FieldNotesFrame>
  );
}
