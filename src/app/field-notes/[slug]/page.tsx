import type { Metadata } from "next";
import Link from "next/link";

import { blockLabels, makeContext } from "@/components/field-notes/blocks/context";
import { FollowBlock } from "@/components/FollowBlock";
import { FieldNotesFrame } from "@/components/field-notes/FieldNotesFrame";
import { FieldNoteTracker } from "@/components/field-notes/FieldNoteTracker";
import { JsonLd } from "@/components/JsonLd";
import { NotionBody } from "@/components/field-notes/blocks/NotionBlocks";
import { Signoff } from "@/components/field-notes/Signoff";
import { noSuchPage } from "@/lib/content/missing";
import { getNoteBody, getSiteContent, type SiteContent } from "@/lib/content/store";
import type { FieldNote } from "@/lib/notion/rows";
import { SHARE_CARD_SIZE } from "@/components/ShareCard";
import { withPictureSizes } from "@/lib/content/note-pictures";
import { pagePicture } from "@/lib/seo/metadata";
import { fillIn } from "@/lib/copy/reader";
import { coverImage, fieldNotesT, noteCardUrl, noteJsonLd } from "@/lib/field-notes/meta";
import { mediaUrl } from "@/lib/media/media";
import { pictureProps } from "@/lib/media/display-widths";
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
import { orElse } from "@/lib/notion/next-signal";
import { blocksExcerpt, blocksText } from "@/lib/notion/blocks";
import { fillNodes } from "@/lib/copy/nodes";
import { authorLink, noteAuthor } from "@/lib/site/author";
import { SPONSOR_PATH } from "@/lib/site/sponsor";
import { logFor } from "@/lib/log/log";
import { decodedOrRaw, OG_LOCALE } from "@/lib/site-url";

/** Notion is read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;
/** A note published after the build is drawn on its first visit. */
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

const slugOf = async ({ params }: Props) => decodedOrRaw((await params).slug);

export async function generateStaticParams() {
  const { notes } = await getSiteContent();
  return liveNotes(notes).map((note) => ({ slug: note.slug }));
}

/**
 * The picture a note shares, and its structured data shows: its cover, else
 * the Field Notes picture set in Notion, else its own drawn card
 * (./share-card), so a link to a note never shares bare.
 */
function notePicture(content: SiteContent, note: FieldNote): { url: string; width: number; height?: number; alt: string } {
  const cover = coverImage(note);
  if (cover) return { url: cover, width: 1280, alt: note.title };
  // the picture's own row's words are its alt text
  const shared = pagePicture(content, "meta.field-notes.image");
  if (shared) return { url: shared.url, width: 1280, alt: shared.alt };
  // the card shows the title, so the title says what it is
  return { url: noteCardUrl(note), ...SHARE_CARD_SIZE, alt: note.title };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const content = await getSiteContent();
  const t = fieldNotesT(content);
  const note = findNote(content.notes, await slugOf(props));
  if (!note) return { title: t("meta.field-notes.title"), robots: { index: false } };
  // a body that cannot be read costs the description alone; the page itself asks again, and says so
  const description = note.description || blocksExcerpt(await orElse(() => getNoteBody(note), [], logFor("field-notes"), "a note's body could not be read for its description")) || undefined;
  const image = notePicture(content, note);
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
      locale: OG_LOCALE,
      publishedTime: isoDate(noteDate(note)),
      modifiedTime: note.lastEdited || undefined,
      authors: [note.author || t("field-notes.note.author")],
      tags: note.tags.map((t) => t.name),
      images: [image],
    },
    // Next would copy the Open Graph picture here; it is named so the X card never depends on that
    twitter: { card: "summary_large_image", title: note.title, description, images: [{ url: image.url, alt: image.alt }] },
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
  if (!note) noSuchPage(content);

  // each picture with its file's size, so the text under it never jumps
  const blocks = await withPictureSizes(await getNoteBody(note));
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
          <Link href="/field-notes" className="fn-back" data-enter="">
            {`← ${t("field-notes.back")}`}
          </Link>
          <p className="section-label" data-enter="">
            {note.category?.name ?? t("field-notes.note.category")}
          </p>
          <h1 className="text-display fn-article-title" data-enter="">
            {note.title}
          </h1>
          {note.description ? (
            <p className="fn-standfirst" data-enter="">
              {note.description}
            </p>
          ) : null}
          <p className="fn-article-meta" data-enter="">
            <span className="seal-dot" aria-hidden="true" />
            <time dateTime={isoDate(date)}>{formatDate(date)}</time>
            <span aria-hidden="true">·</span>
            <span>{fillIn(t("field-notes.note.minutes"), { minutes })}</span>
            <span aria-hidden="true">·</span>
            {authorHref ? <AuthorName href={authorHref} name={authorName} className="fn-byline" /> : <span>{authorName}</span>}
          </p>
          {note.tags.length ? (
            <ul className="fn-article-tags" aria-label={t("field-notes.tags.label")} data-enter="">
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
          <figure className="container fn-cover" data-enter="">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              {...pictureProps(mediaUrl(note.cover, "cover"), "(min-width: 1100px) 1000px, 100vw", { eager: true })}
              alt=""
              style={note.coverAt !== undefined ? { objectPosition: `50% ${note.coverAt}%` } : undefined}
            />
          </figure>
        ) : null}

        <div className={note.fullWidth ? "container fn-article fn-article-wide" : "container fn-article"}>
          <NotionBody blocks={blocks} ctx={ctx} font={note.font} />

          <Signoff mark={t("field-notes.note.sigil")} />

          {author ? (
            <aside className="fn-author" aria-label={t("field-notes.note.authorBox")}>
              {author.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  {...pictureProps(mediaUrl(author.image, "portrait"), 72)}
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
      <JsonLd data={noteJsonLd(note, { authorName, wordCount: words.split(/\s+/).filter(Boolean).length, t, image: notePicture(content, note).url })} />
      <FieldNoteTracker slug={note.slug} tags={note.tags.map((tag) => tag.name)} />
    </FieldNotesFrame>
  );
}
