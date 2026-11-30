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
      <header className="container pg-header">
        <p className="section-label" data-fn-reveal="">
          {`✦ ${t("art.ui.label")} ✦`}
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          {t("art.ui.title")}
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          {fillNodes(t("art.ui.intro"), { name: <Link href={ABOUT_PATH}>{t("meta.site.author")}</Link> })}
        </p>
      </header>

      <section className="container pg-section" aria-labelledby="drawings">
        <div className="pg-theme-head" data-fn-reveal="">
          <h2 id="drawings" className="pg-h2">
            {t("art.ui.drawings.heading")}
          </h2>
          <p className="pg-body">{t("art.ui.drawings.intro")}</p>
        </div>
        <ul className="pg-gallery">
          {drawingsWithWords(t).map((drawing) => (
            <li key={drawing.src} data-fn-reveal="">
              <figure>
                <Image src={drawing.src} alt={drawing.alt} width={drawing.width} height={drawing.height} sizes="(min-width: 900px) 22vw, 44vw" />
                <figcaption>{drawing.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <p className="pg-credit" data-fn-reveal="">
          {t("art.credit")}
        </p>
      </section>

      {artSectionsWithWords(t).map((section) => (
        <section key={section.id} className="container pg-section pg-art-row" aria-labelledby={section.id}>
          <div data-fn-reveal="">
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
                    <Image src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes="(min-width: 900px) 34rem, 92vw" />
                    <figcaption>{picture.caption}</figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <ArtPlate plate={section.plate} />
            )}
          </div>
        </section>
      ))}
      <JsonLd data={artJsonLd(copy)} />
    </PageFrame>
  );
}
