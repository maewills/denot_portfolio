import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { pageMeta } from "@/lib/site/meta";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { liveNotes, noteUrl } from "@/lib/field-notes/select";
import { getFieldNotes } from "@/lib/field-notes/store";
import { BIO_LINKS, type BioLink } from "@/lib/site/links";
import { breadcrumbJsonLd, LINKS_PATH, PERSON, PROFILES } from "@/lib/site/person";

/** The newest Field Note is read from Notion at most once a minute. */
export const revalidate = 60;

const TITLE = `${PERSON.name} — links`;

export const metadata: Metadata = pageMeta({
  title: TITLE,
  description: `${PERSON.tagline} Work, CV, writing and where to find ${PERSON.handle}.`,
  path: LINKS_PATH,
  type: "profile",
});

const isExternal = (href: string) => href.startsWith("http");

export default async function LinksPage() {
  const newest = liveNotes((await getFieldNotes()).notes)[0];
  const links: BioLink[] = [...BIO_LINKS];
  if (newest) {
    // The latest note sits just under the featured button.
    links.splice(1, 0, { label: newest.title, note: "Latest Field Note", href: noteUrl(newest) });
  }
  return (
    <main className="bio" data-track-location="links">
      <div className="bio-card">
        <header className="bio-head">
          {PERSON.image ? (
            <Image className="bio-avatar" src={PERSON.image} alt={PERSON.name} width={192} height={192} priority />
          ) : (
            <div className="bio-avatar bio-sigil" aria-hidden="true">
              MW
            </div>
          )}
          <h1 className="bio-name">{PERSON.name}</h1>
          <p className="bio-handle">{PERSON.handle}</p>
          <p className="bio-roles">{PERSON.roles.join(" · ")}</p>
          <p className="bio-line">{PERSON.tagline}</p>
        </header>

        <nav aria-label="Links">
          <ul className="bio-links">
            {links.map((link, i) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={link.featured ? "bio-link bio-link-featured" : "bio-link"}
                  data-bio-position={i + 1}
                  data-bio-label={link.label}
                  {...(isExternal(link.href) ? { target: "_blank", rel: "noopener" } : {})}
                >
                  <span className="bio-link-label">{link.label}</span>
                  {link.note ? <span className="bio-link-note">{link.note}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Social profiles">
          <ul className="bio-social">
            {PROFILES.map((profile) => (
              <li key={profile.id}>
                <a
                  href={profile.href}
                  rel="me noopener"
                  target="_blank"
                  data-social={profile.id}
                  aria-label={`${profile.label}: ${profile.handle}`}
                  title={profile.label}
                >
                  <span aria-hidden="true">{profile.mark}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <p className="bio-foot">
          <Link href="/">denot.app</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/privacy">Privacy</Link>
        </p>
      </div>
      <JsonLd data={breadcrumbJsonLd([{ name: "Links", path: LINKS_PATH }])} />
    </main>
  );
}
