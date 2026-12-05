import Link from "next/link";

import { mediaUrl } from "@/lib/field-notes/media";
import { pictureProps } from "@/lib/field-notes/media-sizes";
import { formatDate, isoDate, noteDate, noteUrl } from "@/lib/field-notes/select";
import { tagClass } from "@/lib/field-notes/notion-colors";
import type { T } from "@/lib/copy/words";
import type { FieldNote } from "@/lib/notion/posts";

/**
 * A note on the Field Notes shelf, drawn as one of the site's book pages
 * (the Selected Work book's parchment, ruled lines and corner ticks): its
 * cover if it has one, the date between diamonds, the title in the display
 * face, its line, its tags. The whole card is the link. `lead` is the card a
 * page opens on: its picture is fetched first (media-sizes.ts, `picture`).
 */
export function FieldNoteCard({
  note,
  feature = false,
  lead = false,
  headingLevel = 2,
  t,
}: {
  note: FieldNote;
  feature?: boolean;
  lead?: boolean;
  headingLevel?: 2 | 3;
  t: T;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const date = noteDate(note);
  return (
    <article className={feature ? "fn-card fn-card-feature" : "fn-card"} data-fn-reveal="">
      <Link href={noteUrl(note)} className="fn-card-link">
        {note.cover ? (
          <span className="fn-card-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              {...pictureProps(mediaUrl(note.cover, "cover"), feature ? "(min-width: 1024px) 560px, 100vw" : "(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw", {
                eager: lead,
              })}
              alt=""
              style={note.coverAt !== undefined ? { objectPosition: `50% ${note.coverAt}%` } : undefined}
            />
          </span>
        ) : null}
        <span className="fn-card-body">
          <span className="fn-card-meta">
            <time dateTime={isoDate(date)}>{formatDate(date)}</time>
          </span>
          {note.category ? <span className="fn-card-category">{note.category.name}</span> : null}
          <Heading className="fn-card-title">
            <span className="fn-card-underline">{note.title}</span>
          </Heading>
          <span className="fn-card-rule" aria-hidden="true" />
          {note.description ? <span className="fn-card-desc">{note.description}</span> : null}
          {note.tags.length ? (
            <span className="fn-card-tags">
              {note.tags.map((t) => (
                <span key={t.name} className={`fn-tag ${tagClass(t.color)}`}>
                  {t.name}
                </span>
              ))}
            </span>
          ) : null}
          <span className="fn-card-more" aria-hidden="true">
            {/* The arrow is drawn in pencil (.fn-card-more::after), so one typed into the words is dropped */}
            {t("field-notes.card.more").replace(/\s*[→↗›»]\s*$/u, "")}
          </span>
        </span>
        <span className="book-corner book-corner-tl" aria-hidden="true" />
        <span className="book-corner book-corner-tr" aria-hidden="true" />
        <span className="book-corner book-corner-bl" aria-hidden="true" />
        <span className="book-corner book-corner-br" aria-hidden="true" />
      </Link>
    </article>
  );
}
