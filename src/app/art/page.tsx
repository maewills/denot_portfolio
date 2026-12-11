import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";

import { ArtPicture } from "@/components/art/ArtPicture";
import { roman } from "@/components/work-parts/roman";
import { ArtPlate } from "@/components/art/ArtPlate";
import { ArtTrack } from "@/components/art/ArtTrack";
import { ArtVideo } from "@/components/art/ArtVideo";
import { PageFrame } from "@/components/chrome/PageFrame";
import { SocialIcon } from "@/components/SocialIcon";
import { JsonLd } from "@/components/JsonLd";
import { parseUrl } from "@/lib/site-url";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { fillNodes } from "@/lib/copy/nodes";
import { artSectionKey, artSectionsWithWords, drawingsWithWords } from "@/lib/copy/art";
import { wordsFor } from "@/lib/copy/slots";
import { ART_SLOTS } from "@/lib/copy/surfaces";
import { fillIn } from "@/lib/copy/reader";
import { CHAPTER_OFFSET, frameFor, PLATE_FRAMES } from "@/lib/frames/wall";
import { chapterTracks, chapterVideo, chaptersOn, DRAWINGS_CHAPTER, elsewhereUrl, isChapterOn, placesOf, type ArtSection } from "@/lib/site/art";
import { hostOf } from "@/lib/site/web-address";
import type { SlotKey } from "@/lib/copy/slots";
import { chapterPictures } from "@/lib/content/art-pictures";
import { framedTracks } from "@/lib/content/bandcamp-tracks";
import { artJsonLd } from "@/lib/seo/jsonld";
import { ABOUT_PATH, ART_PATH } from "@/lib/site/person";
import { NEW_TAB } from "@/lib/notion/href";

/** The words, the pictures, the addresses of her art elsewhere, the tracks,
 *  and which chapters are on the page come from Notion, read at most once a
 *  minute (src/lib/content/store.ts); a track's player, from Bandcamp, at
 *  most once a day (src/lib/content/bandcamp-tracks.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "art", ART_PATH);
}

/** How wide a drawing hangs, and a chapter's picture. */
const GALLERY_SIZES = "(min-width: 900px) 30vw, 46vw";
const CHAPTER_SIZES = "(min-width: 900px) 34rem, 92vw";
/** A track's cover: one of a pair across the chapter's frames from a tablet up, alone across a phone. */
const TRACK_SIZES = "(min-width: 700px) 22rem, 80vw";

/** An https address, or none: all a paragraph's link may be. */
const webAddress = (raw: string | undefined): string | undefined => {
  const url = parseUrl((raw ?? "").trim());
  return url?.protocol === "https:" ? url.toString() : undefined;
};

/**
 * The button under a chapter's words: the code's place (ELSEWHERE), at the
 * address Notion moves it to; or, for a chapter that is in Notion alone,
 * its row's Link, with the place's mark and words when it is on one of
 * those sites and "Visit <site>" when it is anywhere else. Its row's
 * `Link:` line, when it has one, is the button's words wherever it goes.
 */
function placeButton(section: Pick<ArtSection, "place" | "visit">, links: Record<string, string> | undefined, t: (key: SlotKey) => string) {
  if (section.visit) {
    const { url, place, label } = section.visit;
    const site = hostOf(url);
    return { id: place ?? site, icon: place, url, label: label ?? (place ? t(`art.link.${place}`) : fillIn(t("art.link.other"), { site })) };
  }
  if (!section.place) return undefined;
  return { id: section.place, icon: section.place, url: elsewhereUrl(section.place, links), label: t(`art.link.${section.place}`) };
}

export default async function ArtPage() {
  const { copy, links, artPictures, artOff, newArt } = await getSiteContent();
  const t = wordsFor(copy, ART_SLOTS);
  // the pictures set in Notion, each chapter's from its row (src/lib/content/art-pictures.ts)
  const described = (chapter: string) => (n: number) => fillIn(t("art.picture.alt"), { chapter, n });
  // an unticked Art row takes its chapter off the page; the rest close up
  // and renumber, each in its own frame (src/lib/site/art.ts, chaptersOn)
  const showDrawings = isChapterOn(DRAWINGS_CHAPTER, artOff);
  const firstChapter = showDrawings ? 1 : 0;
  const drawings = drawingsWithWords(t);
  const hung = showDrawings ? await chapterPictures(artPictures, DRAWINGS_CHAPTER, described(t("art.ui.drawings.heading"))) : [];
  const sections = await Promise.all(
    chaptersOn(artSectionsWithWords(t, newArt), artOff).map(async (section) => ({
      ...section,
      uploaded: await chapterPictures(artPictures, section.id, described(section.title)),
      // a film in its frame, its tracks in theirs, and where its art is off this site, each as Notion moves it (src/lib/site/art.ts)
      film: chapterVideo(section, links),
      tracks: section.tracks ? await framedTracks(chapterTracks(section, links)) : [],
      // a paragraph that is one link in Notion, as a track's name is: where it goes (https only)
      lines: section.body.map((text, n) => ({ text, href: webAddress(links?.[`${artSectionKey(section.id, "body")}.${n + 1}`]) })),
      elsewhere: placeButton(section, links, t),
    })),
  );
  return (
    <PageFrame location="art">
      <div className="pg-art">
        {/* The album's title page */}
        <header className="container pg-art-title">
          <p className="pg-title-label" data-enter="">
            {t("art.ui.label")}
          </p>
          <h1 className="text-display page-title" data-enter="">
            {t("art.ui.title")}
          </h1>
          <span className="orn-flourish" aria-hidden="true" data-enter="" />
          <p className="page-intro" data-enter="">
            {fillNodes(t("art.ui.intro"), { name: <Link href={ABOUT_PATH}>{t("meta.site.author")}</Link> })}
          </p>
        </header>

        {/* The drawings, each mounted and numbered like a plate in an album */}
        {showDrawings ? (
          <section className="container pg-section pg-chapter" aria-labelledby="drawings">
            <div className="pg-chapter-head" data-enter="">
              <p className="pg-facet-no" aria-hidden="true">
                {roman(1)}
              </p>
              <h2 id="drawings" className="pg-h2">
                {t("art.ui.drawings.heading")}
              </h2>
              <p className="pg-body">{t("art.ui.drawings.intro")}</p>
            </div>
            {/* each in a carved wooden frame of its own (src/lib/frames/wall.ts) */}
            <ul className="pg-gallery">
              {hung.length
                ? // the pictures set on the Image-making row in Notion, in place of
                  // the drawings; one whose shape is not known is kept out of the
                  // oval, which only takes a portrait
                  hung.map((art, i) => (
                    <li key={art.desktop.src} data-enter="" data-wide={art.shape === "wide" ? "" : undefined} data-from-notion="">
                      <figure>
                        <div className="pg-mount" data-frame={frameFor(i, art.shape !== "tall")}>
                          <ArtPicture art={art} sizes={GALLERY_SIZES} />
                        </div>
                        {art.caption ? <figcaption>{art.caption}</figcaption> : null}
                      </figure>
                    </li>
                  ))
                : drawings.map((drawing, i) => (
                    <li key={drawing.src} data-enter="" data-wide={drawing.width > drawing.height ? "" : undefined}>
                      <figure>
                        <div className="pg-mount" data-frame={frameFor(i, drawing.width > drawing.height)}>
                          <Image src={drawing.src} alt={drawing.alt} width={drawing.width} height={drawing.height} sizes={GALLERY_SIZES} />
                        </div>
                        <figcaption>{drawing.caption}</figcaption>
                      </figure>
                    </li>
                  ))}
            </ul>
            <p className="pg-credit" data-enter="">
              {t("art.credit")}
            </p>
          </section>
        ) : null}

        {sections.map((section, i) => (
          <section
            key={section.id}
            className="container pg-section pg-chapter pg-art-row"
            aria-labelledby={section.id}
            data-tracks={!section.uploaded.length && !section.film && section.tracks.length ? "" : undefined}
          >
            <span className="orn-flourish" aria-hidden="true" />
            <div className="pg-art-words" data-enter="">
              <p className="pg-facet-no" aria-hidden="true">
                {roman(i + firstChapter + 1)}
              </p>
              <h2 id={section.id} className="pg-h2">
                {section.title}
              </h2>
              {section.lines.map(({ text, href }) => (
                <p key={text} className="pg-body">
                  {href ? (
                    <a href={href} {...NEW_TAB} aria-label={fillIn(t("art.ui.newTab"), { label: text })}>
                      {text}
                    </a>
                  ) : (
                    text
                  )}
                </p>
              ))}
              {section.elsewhere ? (
                // her art there; a click is counted as social_clicked
                <p className="pg-art-place-line">
                  <a
                    href={section.elsewhere.url}
                    target="_blank"
                    rel={section.elsewhere.icon ? "me noopener" : "noopener noreferrer"}
                    data-social={section.elsewhere.id}
                    className="btn btn-secondary pg-art-place"
                    aria-label={fillIn(t("art.ui.newTab"), { label: section.elsewhere.label })}
                  >
                    {section.elsewhere.icon ? <SocialIcon name={section.elsewhere.icon} /> : null}
                    <span>{section.elsewhere.label}</span>
                  </a>
                </p>
              ) : null}
            </div>
            <div data-enter="">
              {section.uploaded.length ? (
                // the chapter's pictures, set in Notion
                <div className="pg-media" data-from-notion="">
                  {section.uploaded.map((art) => (
                    <figure key={art.desktop.src}>
                      <div className="pg-mount" data-frame={frameFor(section.at + CHAPTER_OFFSET, art.shape !== "tall")}>
                        <ArtPicture art={art} sizes={CHAPTER_SIZES} />
                      </div>
                      {art.caption ? <figcaption>{art.caption}</figcaption> : null}
                    </figure>
                  ))}
                </div>
              ) : section.film ? (
                // a film in the frame, played from YouTube only when pressed
                <div className="pg-media" data-film="">
                  <figure>
                    <div className="pg-mount" data-frame={frameFor(section.at + CHAPTER_OFFSET, true)}>
                      <ArtVideo
                        embedUrl={section.film.embedUrl}
                        title={section.film.caption}
                        label={fillIn(t("art.video.play"), { title: section.film.caption, provider: section.film.provider })}
                        poster={section.film.poster}
                        sizes={CHAPTER_SIZES}
                      />
                    </div>
                    <figcaption>{section.film.caption}</figcaption>
                  </figure>
                </div>
              ) : section.tracks.length ? (
                // its tracks, each in a frame of its own, played from Bandcamp only when pressed
                <div className="pg-media pg-tracks">
                  {section.tracks.map((track, n) => (
                    <figure key={`${n}-${track.url}`}>
                      <div className="pg-mount" data-frame={frameFor(section.at + CHAPTER_OFFSET + n, true)}>
                        <ArtTrack
                          track={track}
                          artist={section.title}
                          from={t("art.track.from")}
                          label={
                            track.player
                              ? fillIn(t("art.track.play"), { title: track.caption })
                              : fillIn(t("art.ui.newTab"), { label: fillIn(t("art.track.open"), { title: track.caption }) })
                          }
                          sizes={TRACK_SIZES}
                        />
                      </div>
                      <figcaption id={`${section.id}-track-${n}`}>{track.caption}</figcaption>
                      {/* a song's words, as its page on Bandcamp gives them: what it is heard as (WCAG 1.2.1) */}
                      {track.lyrics ? (
                        <details className="pg-track-lyrics">
                          <summary aria-describedby={`${section.id}-track-${n}`}>{t("art.track.lyrics")}</summary>
                          {track.lyrics.split(/\n{2,}/).map((verse, v) => (
                            <p key={v}>
                              {verse.split("\n").map((line, l) => (
                                <Fragment key={l}>
                                  {l ? <br /> : null}
                                  {line}
                                </Fragment>
                              ))}
                            </p>
                          ))}
                        </details>
                      ) : null}
                    </figure>
                  ))}
                </div>
              ) : section.pictures.length ? (
                <div className="pg-media">
                  {section.pictures.map((picture) => (
                    <figure key={picture.src}>
                      <div className="pg-mount" data-frame={frameFor(section.at + CHAPTER_OFFSET, picture.width > picture.height)}>
                        <Image src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes={CHAPTER_SIZES} />
                      </div>
                      <figcaption>{picture.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                <div className="pg-mount" data-frame={PLATE_FRAMES[section.at % PLATE_FRAMES.length]}>
                  <ArtPlate plate={section.plate} />
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
      <JsonLd data={artJsonLd(copy, { uploaded: hung, elsewhere: placesOf(sections, links), withDrawings: showDrawings })} />
    </PageFrame>
  );
}
