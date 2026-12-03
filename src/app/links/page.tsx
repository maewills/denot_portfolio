import type { Metadata } from "next";
import Link from "next/link";

import { SocialIcon, type IconName } from "@/components/SocialIcon";
import { JsonLd } from "@/components/field-notes/JsonLd";
import { getSiteContent } from "@/lib/content/store";
import { sitePageMetadata } from "@/lib/copy/metadata";
import { bioLinksWithWords, personWithWords, profilesWithWords } from "@/lib/copy/pages";
import { fillIn, makeT, resolveCopy } from "@/lib/copy/slots";
import { liveNotes, noteUrl } from "@/lib/field-notes/select";
import { picture } from "@/lib/field-notes/media-sizes";
import { portraitOf } from "@/lib/site/author";
import { breadcrumbJsonLd } from "@/lib/site/jsonld";
import type { BioLink } from "@/lib/site/links";
import { LINKS_PATH, PERSON } from "@/lib/site/person";

/** The words and the newest Field Note come from Notion, read at most once a minute. */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return sitePageMetadata(await getSiteContent(), "links", LINKS_PATH, "profile");
}

const isExternal = (href: string) => href.startsWith("http");

/**
 * The link-in-bio page: phone first, one narrow column, no nav and no leaf
 * pile, because it is opened inside social apps on mobile data. It reads in
 * full with no script.
 */
export default async function LinksPage() {
  const { copy, notes, people } = await getSiteContent();
  const portrait = portraitOf(people);
  const t = makeT(resolveCopy(copy, ["links.", "profile.", "meta.site.author", "footer.legal.privacy", "jsonld.crumb.links"]));
  const name = t("meta.site.author");
  const person = personWithWords(t);
  const links: BioLink[] = bioLinksWithWords(t);
  const newest = liveNotes(notes)[0];
  // The latest note sits just under the featured button.
  if (newest) links.splice(1, 0, { href: noteUrl(newest), label: newest.title, note: t("links.ui.latest") });
  return (
    <main className="bio" data-track-location="links">
      <div className="bio-card">
        <header className="bio-head">
          {portrait ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="bio-avatar"
              {...picture(portrait.src, 96, { eager: true })}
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
                  {...(isExternal(link.href) ? { target: "_blank", rel: "noopener" } : {})}
                >
                  <span className="bio-link-label">{link.label}</span>
                  {link.note ? <span className="bio-link-note">{link.note}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t("links.ui.social")}>
          <ul className="bio-social">
            {profilesWithWords(t).map((profile) => (
              <li key={profile.id}>
                <a
                  href={profile.href}
                  rel="me noopener"
                  target="_blank"
                  data-social={profile.id}
                  aria-label={fillIn(t("links.ui.profile"), { label: profile.label, handle: profile.handle })}
                >
                  <SocialIcon name={profile.id as IconName} />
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
    </main>
  );
}
