import Image from "next/image";
import Link from "next/link";

import { type CaseStudy, workUrl } from "@/lib/site/work";

/** One case study on the Work page: its picture, what it is, and the way in. */
export function WorkCard({ study }: { study: CaseStudy }) {
  const picture = study.media?.[0];
  return (
    <article className="pg-card" data-fn-reveal="">
      <Link href={workUrl(study)} className="pg-card-link">
        <div className={picture ? "pg-card-art pg-card-shot" : "pg-card-art"}>
          {picture ? (
            <Image src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes="(min-width: 900px) 30vw, 90vw" />
          ) : (
            <Image src={study.image} alt="" width={220} height={220} sizes="136px" />
          )}
        </div>
        <div className="pg-card-text">
          <p className="pg-card-kind">
            {study.kind}
            {study.year ? ` · ${study.year}` : ""}
          </p>
          <h3 className="pg-card-name">{study.name}</h3>
          <p className="pg-card-tagline">{study.tagline}</p>
          <p className="pg-body">{study.summary}</p>
          <p className="pg-card-more">Read the case study</p>
        </div>
      </Link>
    </article>
  );
}
