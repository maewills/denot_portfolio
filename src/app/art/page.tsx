import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ArtPlate } from "@/components/ArtPlates";
import { PageFrame } from "@/components/PageFrame";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/copy/metadata";
import { fillNodes } from "@/lib/copy/nodes";
import { artSectionsWithWords, drawingsWithWords } from "@/lib/copy/pages";
import { makeT, resolveCopy } from "@/lib/copy/slots";
import { artJsonLd } from "@/lib/site/jsonld";
import { ABOUT_PATH, ART_PATH } from "@/lib/site/person";

/** Chapter numbers, as a book sets them. */
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

/** An eclectic wall: each picture in a frame of its own (site-pages.css, "The frames"). */
const FRAMES = ["gilt", "walnut", "ebony", "oval", "painted", "silver", "tortoise", "gilt", "walnut", "ebony", "painted"] as const;
const frameAt = (i: number) => FRAMES[i % FRAMES.length];

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "art", ART_PATH);
}

export default async function ArtPage() {
  const { copy } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["art.", "meta.site.author"]));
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
          <ul className="pg-gallery">
            {drawingsWithWords(t).map((drawing, i) => (
              <li key={drawing.src} data-fn-reveal="" data-wide={drawing.width > drawing.height ? "" : undefined}>
                <figure>
                  <div className="pg-mount" data-frame={drawing.width > drawing.height && frameAt(i) === "oval" ? "silver" : frameAt(i)}>
                    <Image src={drawing.src} alt={drawing.alt} width={drawing.width} height={drawing.height} sizes="(min-width: 900px) 30vw, 46vw" />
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

        {artSectionsWithWords(t).map((section, i) => (
          <section key={section.id} className="container pg-section pg-chapter pg-art-row" aria-labelledby={section.id}>
            <span className="orn-flourish" aria-hidden="true" />
            <div className="pg-art-words" data-fn-reveal="">
              <p className="pg-facet-no" aria-hidden="true">
                {ROMAN[i + 1]}
              </p>
              <h2 id={section.id} className="pg-h2">
                {section.title}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="pg-body">
                  {paragraph}
                </p>
              ))}
            </div>
            <div data-fn-reveal="">
              {section.pictures.length ? (
                <div className="pg-media">
                  {section.pictures.map((picture) => (
                    <figure key={picture.src}>
                      <div className="pg-mount" data-frame={frameAt(i + 6)}>
                        <Image src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes="(min-width: 900px) 34rem, 92vw" />
                      </div>
                      <figcaption>{picture.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                <div className="pg-mount" data-frame={["walnut", "gilt", "ebony"][i % 3]}>
                  <ArtPlate plate={section.plate} />
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
      <JsonLd data={artJsonLd(copy)} />
    </PageFrame>
  );
}
