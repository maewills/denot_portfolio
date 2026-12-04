import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { blockLabels, makeContext } from "@/components/field-notes/context";
import { FollowBlock } from "@/components/FollowBlock";
import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { FieldNoteTracker } from "@/components/field-notes/FieldNoteTracker";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { NotionBody } from "@/components/field-notes/NotionBlocks";
import { Handwritten } from "@/components/ornaments/Handwritten";
import { getSiteContent } from "@/lib/content/store";
import { pagePicture } from "@/lib/copy/metadata";
import { fillIn } from "@/lib/copy/words";
import { coverImage, fieldNotesT, noteJsonLd } from "@/lib/field-notes/meta";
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
import { getNoteBody } from "@/lib/content/store";
import { blocksExcerpt, blocksText } from "@/lib/notion/blocks";
import { fillNodes } from "@/lib/copy/nodes";
import { authorLink, noteAuthor } from "@/lib/site/author";
import { SPONSOR_PATH } from "@/lib/site/support";

/** Notion is read at most once a minute (src/lib/content/store.ts). */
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
  const { notes } = await getSiteContent();
  return liveNotes(notes).map((note) => ({ slug: note.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const content = await getSiteContent();
  const t = fieldNotesT(content);
  const note = findNote(content.notes, await slugOf(props));
  if (!note) return { title: t("meta.field-notes.title"), robots: { index: false } };
  const description = note.description || blocksExcerpt(await getNoteBody(note).catch(() => [])) || undefined;
  const image = coverImage(note) ?? pagePicture(content, "meta.field-notes.image")?.url;
  const title = fillIn(t("meta.field-notes.note.title"), { title: note.title });
  return {
    title,
    description,
    alternates: { canonical: noteUrl(note) },
    openGraph: {
      title: note.title,
      description,
      type: "article",
      url: noteUrl(note),
      siteName: t("meta.site.name"),
      locale: "en_US",
      publishedTime: isoDate(noteDate(note)),
      modifiedTime: note.lastEdited || undefined,
      authors: [note.author || t("field-notes.note.author")],
      tags: note.tags.map((t) => t.name),
      ...(image ? { images: [{ url: image, width: 1280 }] } : {}),
    },
    // Next would copy the Open Graph picture here; it is named so the X card never depends on that
    twitter: { card: image ? "summary_large_image" : "summary", title: note.title, description, ...(image ? { images: [image] } : {}) },
  };
}

/** An author's name as a link to their page: rel="author", and a new tab only
 *  for an address off this site. */
function AuthorName({ href, name, className }: { href: string; name: string; className?: string }) {
  return href.startsWith("/") ? (
    <Link href={href} rel="author" className={className}>
      {name}
    </Link>
  ) : (
    <a href={href} rel="author noopener" target="_blank" className={className}>
      {name}
    </a>
  );
}

export default async function FieldNotePage(props: Props) {
  const content = await getSiteContent();
  const { notes, people } = content;
  const t = fieldNotesT(content);
  const live = liveNotes(notes);
  const note = findNote(notes, await slugOf(props));
  if (!note) notFound();

  const blocks = await getNoteBody(note);
  const ctx = makeContext(blocks, (id) => urlForNotionId(live, id), blockLabels(t));
  const words = blocksText(blocks);
  const minutes = readingMinutes(words);
  // the Person the note's Author names; Megan's row when it names her or nobody
  const author = noteAuthor(note.author, people, t("field-notes.note.author"));
  const authorName = author?.name ?? (note.author || t("field-notes.note.author"));
  const authorHref = author ? authorLink(author) : undefined;
  const [newer, older] = neighbours(live, note.slug);
  const date = noteDate(note);

  return (
    <FieldNotesFrame name={t("field-notes.name")} date={isoDate(date).slice(0, 10).split("-").reverse().map((part, i) => (i === 2 ? part.slice(2) : part)).join("·")}>
      <article className="fn-article-page">
        <header className={note.fullWidth ? "container fn-article fn-article-wide" : "container fn-article"}>
          <Link href="/field-notes" className="fn-back" data-fn-reveal="">
            {`← ${t("field-notes.back")}`}
          </Link>
          <p className="section-label" data-fn-reveal="">
            {note.category?.name ?? t("field-notes.note.category")}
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
            <span>{fillIn(t("field-notes.note.minutes"), { minutes })}</span>
            <span aria-hidden="true">·</span>
            {authorHref ? <AuthorName href={authorHref} name={authorName} className="fn-byline" /> : <span>{authorName}</span>}
          </p>
          {note.tags.length ? (
            <ul className="fn-article-tags" aria-label={t("field-notes.tags.label")} data-fn-reveal="">
              {note.tags.map((tag) => (
                <li key={tag.name}>
                  <Link href={tagUrl(tagSlug(tag.name))} className={`fn-tag fn-tag-link ${tagClass(tag.color)}`}>
                    {tag.name}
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
            <Handwritten text={t("field-notes.note.sigil")} className="fn-signoff-mark" />
            <span className="fn-signoff-line" />
          </div>

          {author ? (
            <aside className="fn-author" aria-label={t("field-notes.note.authorBox")}>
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
                <p className="fn-author-name">{authorHref ? <AuthorName href={authorHref} name={author.name} /> : author.name}</p>
                {author.role ? <p className="fn-author-role">{author.role}</p> : null}
                {author.bio ? <p className="fn-author-bio">{author.bio}</p> : null}
              </div>
            </aside>
          ) : null}

          <p className="fn-support" data-track-location="field-note-support">
            {fillNodes(t("field-notes.note.support"), {
              link: (
                <Link href={SPONSOR_PATH} data-support="page">
                  {t("field-notes.note.supportLink")}
                </Link>
              ),
            })}
          </p>

          {newer || older ? (
            <nav className="fn-pager" aria-label={t("field-notes.note.more")}>
              {newer ? (
                <Link href={noteUrl(newer)} className="fn-pager-link fn-pager-newer">
                  <span className="fn-pager-label">{`← ${t("field-notes.note.newer")}`}</span>
                  <span className="fn-pager-title">{newer.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {older ? (
                <Link href={noteUrl(older)} className="fn-pager-link fn-pager-older">
                  <span className="fn-pager-label">{`${t("field-notes.note.older")} →`}</span>
                  <span className="fn-pager-title">{older.title}</span>
                </Link>
              ) : null}
            </nav>
          ) : null}

          <p className="fn-all">
            <Link href="/field-notes" className="btn btn-secondary btn-small">
              {t("field-notes.note.all")}
            </Link>
          </p>
        </div>
      </article>
      <div className="container pg-section fn-follow">
        <FollowBlock />
      </div>
      <JsonLd data={noteJsonLd(note, { authorName, wordCount: words.split(/\s+/).filter(Boolean).length, t })} />
      <FieldNoteTracker slug={note.slug} tags={note.tags.map((tag) => tag.name)} />
    </FieldNotesFrame>
  );
}
