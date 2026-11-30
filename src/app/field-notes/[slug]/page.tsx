import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { makeContext } from "@/components/field-notes/context";
import { FollowBlock } from "@/components/FollowBlock";
import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { FieldNoteTracker } from "@/components/field-notes/FieldNoteTracker";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { NotionBody } from "@/components/field-notes/NotionBlocks";
import { coverImage, DEFAULT_AUTHOR, FIELD_NOTES_TITLE, noteJsonLd } from "@/lib/field-notes/meta";
import { mediaUrl } from "@/lib/field-notes/media";
import { picture } from "@/lib/field-notes/media-sizes";
import { tagClass } from "@/lib/field-notes/notion-colors";
import {
  findNote,
  formatDate,
  isoDate,
  liveNotes,
  neighbours,
  noteDate,
  noteUrl,
  readingMinutes,
  tagSlug,
  tagUrl,
  urlForNotionId,
} from "@/lib/field-notes/select";
import { getFieldNotes, getNoteBody } from "@/lib/field-notes/store";
import { blocksExcerpt, blocksText } from "@/lib/notion/blocks";
import { authorOf } from "@/lib/notion/posts";

/** Notion is read at most once a minute (src/lib/field-notes/store.ts). */
export const revalidate = 60;
/** A note published after the build is drawn on its first visit. */
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

const slugOf = async ({ params }: Props) => {
  const { slug } = await params;
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
};

export async function generateStaticParams() {
  const { notes } = await getFieldNotes();
  return liveNotes(notes).map((note) => ({ slug: note.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { notes } = await getFieldNotes();
  const note = findNote(notes, await slugOf(props));
  if (!note) return { title: `${FIELD_NOTES_TITLE} — Denot`, robots: { index: false } };
  const description = note.description || blocksExcerpt(await getNoteBody(note).catch(() => [])) || undefined;
  const image = coverImage(note);
  const title = `${note.title} — ${FIELD_NOTES_TITLE} — Denot`;
  return {
    title,
    description,
    alternates: { canonical: noteUrl(note) },
    openGraph: {
      title: note.title,
      description,
      type: "article",
      url: noteUrl(note),
      siteName: "Denot",
      locale: "en_US",
      publishedTime: isoDate(noteDate(note)),
      modifiedTime: note.lastEdited || undefined,
      authors: [note.author || DEFAULT_AUTHOR],
      tags: note.tags.map((t) => t.name),
      ...(image ? { images: [{ url: image, width: 1280 }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title: note.title, description },
  };
}

export default async function FieldNotePage(props: Props) {
  const { notes, people } = await getFieldNotes();
  const live = liveNotes(notes);
  const note = findNote(notes, await slugOf(props));
  if (!note) notFound();

  const blocks = await getNoteBody(note);
  const ctx = makeContext(blocks, (id) => urlForNotionId(live, id));
  const words = blocksText(blocks);
  const minutes = readingMinutes(words);
  const author = authorOf(note, people);
  const authorName = author?.name ?? (note.author || DEFAULT_AUTHOR);
  const [newer, older] = neighbours(live, note.slug);
  const date = noteDate(note);

  return (
    <FieldNotesFrame>
      <article className="fn-article-page">
        <header className={note.fullWidth ? "container fn-article fn-article-wide" : "container fn-article"}>
          <Link href="/field-notes" className="fn-back" data-fn-reveal="">
            ← Field Notes
          </Link>
          <p className="section-label" data-fn-reveal="">
            ✦ {note.category?.name ?? "Field Note"} ✦
          </p>
          <h1 className="text-display fn-article-title" data-fn-reveal="">
            {note.title}
          </h1>
          {note.description ? (
            <p className="fn-standfirst" data-fn-reveal="">
              {note.description}
            </p>
          ) : null}
          <p className="fn-article-meta" data-fn-reveal="">
            <span className="seal-dot" aria-hidden="true" />
            <time dateTime={isoDate(date)}>{formatDate(date)}</time>
            <span aria-hidden="true">·</span>
            <span>{minutes} min read</span>
            <span aria-hidden="true">·</span>
            <span>{authorName}</span>
          </p>
          {note.tags.length ? (
            <ul className="fn-article-tags" aria-label="Tags" data-fn-reveal="">
              {note.tags.map((t) => (
                <li key={t.name}>
                  <Link href={tagUrl(tagSlug(t.name))} className={`fn-tag fn-tag-link ${tagClass(t.color)}`}>
                    {t.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        {note.cover ? (
          <figure className="container fn-cover" data-fn-reveal="">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              {...picture(mediaUrl(note.cover, "cover"), "(min-width: 1100px) 1000px, 100vw", { eager: true })}
              alt=""
              style={note.coverAt !== undefined ? { objectPosition: `50% ${note.coverAt}%` } : undefined}
            />
          </figure>
        ) : null}

        <div className={note.fullWidth ? "container fn-article fn-article-wide" : "container fn-article"}>
          <NotionBody blocks={blocks} ctx={ctx} font={note.font} />

          <div className="fn-signoff" aria-hidden="true">
            <span className="fn-signoff-line" />
            <span className="fn-signoff-mark">MW</span>
            <span className="fn-signoff-line" />
          </div>

          {author ? (
            <aside className="fn-author" aria-label="About the author">
              {author.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  {...picture(mediaUrl(author.image, "portrait"), 72)}
                  alt=""
                  width={72}
                  height={72}
                  style={author.imageAt !== undefined ? { objectPosition: `50% ${author.imageAt}%` } : undefined}
                />
              ) : null}
              <div>
                <p className="fn-author-name">{author.name}</p>
                {author.role ? <p className="fn-author-role">{author.role}</p> : null}
                {author.bio ? <p className="fn-author-bio">{author.bio}</p> : null}
              </div>
            </aside>
          ) : null}

          {newer || older ? (
            <nav className="fn-pager" aria-label="More field notes">
              {newer ? (
                <Link href={noteUrl(newer)} className="fn-pager-link fn-pager-newer">
                  <span className="fn-pager-label">← Newer note</span>
                  <span className="fn-pager-title">{newer.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {older ? (
                <Link href={noteUrl(older)} className="fn-pager-link fn-pager-older">
                  <span className="fn-pager-label">Older note →</span>
                  <span className="fn-pager-title">{older.title}</span>
                </Link>
              ) : null}
            </nav>
          ) : null}

          <p className="fn-all">
            <Link href="/field-notes" className="btn btn-secondary btn-small">
              All field notes
            </Link>
          </p>
        </div>
      </article>
      <div className="container pg-section fn-follow">
        <FollowBlock />
      </div>
      <JsonLd data={noteJsonLd(note, { authorName, wordCount: words.split(/\s+/).filter(Boolean).length })} />
      <FieldNoteTracker slug={note.slug} tags={note.tags.map((t) => t.name)} />
    </FieldNotesFrame>
  );
}
