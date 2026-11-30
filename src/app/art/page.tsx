import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ArtPlate } from "@/components/ArtPlates";
import { PageFrame } from "@/components/PageFrame";
import { pageMeta } from "@/lib/site/meta";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { artJsonLd, DRAWINGS, DRAWINGS_CREDIT, SECTIONS } from "@/lib/site/art";
import { ABOUT_PATH, ART_PATH, PERSON } from "@/lib/site/person";

const TITLE = `Art — ${PERSON.name}`;
const DESCRIPTION = `The art of ${PERSON.name}: image-making, dance, World Zombie Day: London, and a work of historical nautical fiction.`;

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: ART_PATH });

export default function ArtPage() {
  return (
    <PageFrame location="art">
      <header className="container pg-header">
        <p className="section-label" data-fn-reveal="">
          ✦ Art ✦
        </p>
        <h1 className="text-display fn-title" data-fn-reveal="">
          Art
        </h1>
        <p className="fn-intro" data-fn-reveal="">
          <Link href={ABOUT_PATH}>{PERSON.name}</Link> was a dancer before she was a designer. Symbolism, voice and
          atmosphere are still her working materials.
        </p>
      </header>

      <section className="container pg-section" aria-labelledby="drawings">
        <div className="pg-theme-head" data-fn-reveal="">
          <h2 id="drawings" className="pg-h2">
            Image-making
          </h2>
          <p className="pg-body">
            The creatures and autumn scenes that live on this site: a steady pull toward the vintage and the uncanny.
          </p>
        </div>
        <ul className="pg-gallery">
          {DRAWINGS.map((drawing) => (
            <li key={drawing.src} data-fn-reveal="">
              <figure>
                <Image src={drawing.src} alt={drawing.alt} width={drawing.width} height={drawing.height} sizes="(min-width: 900px) 22vw, 44vw" />
                <figcaption>{drawing.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <p className="pg-credit" data-fn-reveal="">
          {DRAWINGS_CREDIT}
        </p>
      </section>

      {SECTIONS.map((section) => (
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
      <JsonLd data={artJsonLd()} />
    </PageFrame>
  );
}
