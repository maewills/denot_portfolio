import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ArtPicture } from "@/components/art/ArtPicture";
import { ArtPlate } from "@/components/art/ArtPlate";
import { ArtVideo } from "@/components/art/ArtVideo";
import { PageFrame } from "@/components/PageFrame";
import { SocialIcon } from "@/components/SocialIcon";
import { JsonLd } from "@/components/JsonLd";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { fillNodes } from "@/lib/copy/nodes";
import { artSectionsWithWords, drawingsWithWords } from "@/lib/copy/profile";
import { wordsFor } from "@/lib/copy/slots";
import { ART_SLOTS } from "@/lib/copy/surfaces";
import { fillIn } from "@/lib/copy/reader";
import { CHAPTER_OFFSET, frameFor, PLATE_FRAMES } from "@/lib/frames/wall";
import { chapterVideo, chaptersOn, DRAWINGS_CHAPTER, elsewhereUrl, isChapterOn, placesOf } from "@/lib/site/art";
import { chapterPictures } from "@/lib/content/art-pictures";
import { artJsonLd } from "@/lib/seo/jsonld";
import { ABOUT_PATH, ART_PATH } from "@/lib/site/person";

/** Chapter numbers, as a book sets them. */
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

/** The words, the pictures, the addresses of her art elsewhere, and which
 *  chapters are on the page come from Notion, read at most once a minute
 *  (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "art", ART_PATH);
}

/** How wide a drawing hangs, and a chapter's picture. */
const GALLERY_SIZES = "(min-width: 900px) 30vw, 46vw";
const CHAPTER_SIZES = "(min-width: 900px) 34rem, 92vw";

export default async function ArtPage() {
  const { copy, links, artPictures, artOff } = await getSiteContent();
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
    chaptersOn(artSectionsWithWords(t), artOff).map(async (section) => ({
      ...section,
      uploaded: await chapterPictures(artPictures, section.id, described(section.title)),
      // a film in its frame, and where its art is off this site, each as Notion moves it (src/lib/site/art.ts)
      film: chapterVideo(section, links),
      elsewhere: section.place ? { id: section.place, url: elsewhereUrl(section.place, links), label: t(`art.link.${section.place}`) } : undefined,
    })),
  );
  return (
    <PageFrame location="art">
      <div className="pg-art">
        {/* The album's title page */}
        <header className="container pg-art-title">
          <p className="pg-title-label" data-fn-reveal="">
            {t("art.ui.label")}
          </p>
          <h1 className="text-display fn-title" data-fn-reveal="">
            {t("art.ui.title")}
          </h1>
          <span className="orn-flourish" aria-hidden="true" data-fn-reveal="" />
          <p className="fn-intro" data-fn-reveal="">
            {fillNodes(t("art.ui.intro"), { name: <Link href={ABOUT_PATH}>{t("meta.site.author")}</Link> })}
          </p>
        </header>

        {/* The drawings, each mounted and numbered like a plate in an album */}
        {showDrawings ? (
          <section className="container pg-section pg-chapter" aria-labelledby="drawings">
            <div className="pg-chapter-head" data-fn-reveal="">
              <p className="pg-facet-no" aria-hidden="true">
                {ROMAN[0]}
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
                    <li key={art.desktop.src} data-fn-reveal="" data-wide={art.shape === "wide" ? "" : undefined} data-from-notion="">
                      <figure>
                        <div className="pg-mount" data-frame={frameFor(i, art.shape !== "tall")}>
                          <ArtPicture art={art} sizes={GALLERY_SIZES} />
                        </div>
                        {art.caption ? <figcaption>{art.caption}</figcaption> : null}
                      </figure>
                    </li>
                  ))
                : drawings.map((drawing, i) => (
                    <li key={drawing.src} data-fn-reveal="" data-wide={drawing.width > drawing.height ? "" : undefined}>
                      <figure>
                        <div className="pg-mount" data-frame={frameFor(i, drawing.width > drawing.height)}>
                          <Image src={drawing.src} alt={drawing.alt} width={drawing.width} height={drawing.height} sizes={GALLERY_SIZES} />
                        </div>
                        <figcaption>{drawing.caption}</figcaption>
                      </figure>
                    </li>
                  ))}
            </ul>
            <p className="pg-credit" data-fn-reveal="">
              {t("art.credit")}
            </p>
          </section>
        ) : null}

        {sections.map((section, i) => (
          <section key={section.id} className="container pg-section pg-chapter pg-art-row" aria-labelledby={section.id}>
            <span className="orn-flourish" aria-hidden="true" />
            <div className="pg-art-words" data-fn-reveal="">
              <p className="pg-facet-no" aria-hidden="true">
                {ROMAN[i + firstChapter]}
              </p>
              <h2 id={section.id} className="pg-h2">
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="pg-body">
                  {paragraph}
                </p>
              ))}
              {section.elsewhere ? (
                // her art there; a click is counted as social_clicked
                <p className="pg-art-place-line">
                  <a
                    href={section.elsewhere.url}
                    target="_blank"
                    rel="me noopener"
                    data-social={section.elsewhere.id}
                    className="btn btn-secondary pg-art-place"
                    aria-label={fillIn(t("art.ui.newTab"), { label: section.elsewhere.label })}
                  >
                    <SocialIcon name={section.elsewhere.id} />
                    <span>{section.elsewhere.label}</span>
                  </a>
                </p>
              ) : null}
            </div>
            <div data-fn-reveal="">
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
