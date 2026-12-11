import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import "./links.css";
import { BioMotion } from "@/components/links/BioMotion";
import { BioScene } from "@/components/links/BioScene";
import { MAIN_ID } from "@/components/chrome/SkipLink";
import { SocialIcon } from "@/components/SocialIcon";
import { JsonLd } from "@/components/JsonLd";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/seo/metadata";
import { bioLinksWithWords } from "@/lib/copy/links";
import { personWithWords, profilesWithWords } from "@/lib/copy/profile";
import { wordsFor } from "@/lib/copy/slots";
import { LINKS_SLOTS } from "@/lib/copy/surfaces";
import { fillIn } from "@/lib/copy/reader";
import { liveNotes, noteUrl } from "@/lib/field-notes/select";
import { pictureProps } from "@/lib/media/display-widths";
import { portraitOf } from "@/lib/site/author";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import type { BioLink } from "@/lib/site/links";
import { LINKS_PATH, PERSON } from "@/lib/site/person";

/** The words and the newest Field Note come from Notion, read at most once a minute. */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "links", LINKS_PATH, "profile");
}

const isExternal = (href: string) => href.startsWith("http");

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** The bookplate's words round the portrait: "From the library of · Denot · London · ". */
const RING_RADIUS = 76;
const RING_PATH = `M100 ${100 - RING_RADIUS}a${RING_RADIUS} ${RING_RADIUS} 0 1 1 0 ${2 * RING_RADIUS}a${RING_RADIUS} ${RING_RADIUS} 0 1 1 0 ${-2 * RING_RADIUS}`;

/**
 * The link-in-bio page: phone first, one narrow column, no nav and no leaf
 * pile, because it is opened inside social apps on mobile data. It reads in
 * full with no script. Behind it, the home page's opening landscape moves in
 * parallax (BioScene, BioMotion, links.css; docs/links.md).
 */
export default async function LinksPage() {
  const { copy, notes, people } = await getSiteContent();
  const portrait = portraitOf(people);
  const t = wordsFor(copy, LINKS_SLOTS);
  const name = t("meta.site.author");
  const person = personWithWords(t);
  const links: BioLink[] = bioLinksWithWords(t);
  const newest = liveNotes(notes)[0];
  // The latest note sits just under the featured button.
  if (newest) links.splice(1, 0, { href: noteUrl(newest), label: newest.title, note: t("links.ui.latest"), latest: true });
  const profiles = profilesWithWords(t);
  return (
    <main id={MAIN_ID} className="bio" data-track-location="links">
      <BioScene />
      <div className="bio-card" style={{ "--n": links.length } as Vars}>
        <header className="bio-head">
          <div className="bio-portrait">
            <svg className="bio-ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
              <defs>
                <path id="bio-ring-path" d={RING_PATH} />
              </defs>
              <circle cx="100" cy="100" r={RING_RADIUS - 11} />
              <text>
                <textPath href="#bio-ring-path" textLength={Math.round(2 * Math.PI * RING_RADIUS)} lengthAdjust="spacing">
                  {`${t("ex.bookplate.top")} · ${t("ex.bookplate.bottom")} · `}
                </textPath>
              </text>
            </svg>
            {portrait ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="bio-avatar"
                {...pictureProps(portrait.src, 96, { eager: true })}
                alt={name}
                width={96}
                height={96}
                style={portrait.at !== undefined ? { objectPosition: `50% ${portrait.at}%` } : undefined}
              />
            ) : (
              <div className="bio-avatar bio-sigil" aria-hidden="true">
                {t("links.ui.sigil")}
              </div>
            )}
          </div>
          <h1 className="bio-name">{name}</h1>
          <p className="bio-handle">{PERSON.handle}</p>
          <p className="bio-roles">{person.roles.join(" · ")}</p>
          <p className="bio-line">{person.tagline}</p>
        </header>

        <nav aria-label={t("links.ui.nav")}>
          <ul className="bio-links">
            {links.map((link, i) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={link.featured ? "bio-link bio-link-featured" : "bio-link"}
                  data-bio-position={i + 1}
                  data-bio-label={link.label}
                  data-bio-latest={link.latest ? "" : undefined}
                  style={{ "--i": i } as Vars}
                  {...(isExternal(link.href) ? { target: "_blank", rel: "noopener" } : {})}
                >
                  {link.featured ? (
                    <>
                      <span className="bio-link-wipe" aria-hidden="true" />
                      <span className="bio-link-gilt" aria-hidden="true" />
                    </>
                  ) : null}
                  <span className="bio-link-label">
                    <span className="bio-link-words">{link.label}</span>
                  </span>
                  {link.note ? <span className="bio-link-note">{link.note}</span> : null}
                  <span className="bio-link-arrow" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t("links.ui.social")}>
          <ul className="bio-social">
            {profiles.map((profile, j) => (
              <li key={profile.id} data-tip={profile.label} style={{ "--j": j } as Vars}>
                <a
                  href={profile.href}
                  rel="me noopener"
                  target="_blank"
                  data-social={profile.id}
                  aria-label={fillIn(t("links.ui.profile"), { label: profile.label, handle: profile.handle })}
                >
                  <SocialIcon name={profile.id} />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <p className="bio-foot">
          <Link href="/">{t("links.ui.home")}</Link>
          <span aria-hidden="true">{" · "}</span>
          <Link href="/privacy">{t("footer.legal.privacy")}</Link>
        </p>
      </div>
      <JsonLd data={breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.links"), path: LINKS_PATH }])} />
      <BioMotion />
    </main>
  );
}
