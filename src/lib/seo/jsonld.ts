/**
 * Structured data for the pages about Megan: each page says which person it
 * is about, in the words of its Site Copy slots. The person herself is
 * described once (personJsonLd), and every page's graph (structuredData,
 * layout.tsx) names the site and Denot around her. A work with structured
 * data of its own on its own site is named there, by the id that site gives
 * it, from its case study (studyJsonLd's `about`).
 */
import { projects, workUrl } from "@/lib/site/projects";
import { commaList } from "@/lib/seo/metadata";
import { drawingsWithWords } from "@/lib/copy/art";
import { cvWithWords } from "@/lib/copy/cv";
import { entriesWithWords } from "@/lib/copy/portfolio";
import { personWithWords } from "@/lib/copy/profile";
import { copyReader, type SiteCopy } from "@/lib/copy/slots";
import { fillIn } from "@/lib/copy/reader";
import { projectKey } from "@/lib/copy/projects";
import { ABOUT_PATH, ART_PATH, CV_PATH, FACTS_UPDATED, LOGO, ORGANIZATION_ID, PERSON, PERSON_ID, SAME_AS, WEBSITE_ID, WORK_PATH } from "@/lib/site/person";
import { SITE_URL } from "@/lib/site-url";
import { sizedMedia } from "@/lib/media/display-widths";
import { entryUrl, type WorkEntry } from "@/lib/site/portfolio";
import type { ProjectShot } from "@/lib/site/project-types";

/** The trail from the home page down to a page. */
export function breadcrumbJsonLd(copy: SiteCopy, trail: { name: string; path: string }[]) {
  const t = copyReader(copy);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: t("meta.site.name"), path: "/" }, ...trail].map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: step.name,
      item: `${SITE_URL}${step.path}`,
    })),
  };
}

/** The About page: a profile page whose subject is Megan, and her questions. */
export function profilePageJsonLd(copy: SiteCopy) {
  const t = copyReader(copy);
  const person = personWithWords(t);
  const url = `${SITE_URL}${ABOUT_PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": `${url}#profile`,
      url,
      name: t("meta.about.title"),
      description: person.description,
      inLanguage: "en",
      dateModified: FACTS_UPDATED,
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: { "@id": PERSON_ID },
      about: { "@id": PERSON_ID },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${url}#questions`,
      mainEntity: person.questions.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
    breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.about"), path: ABOUT_PATH }]),
  ];
}

const isYear = (text: string) => /^\d{4}$/.test(text);

/** The CV page: the same person, with her employers and education attached. */
export function cvJsonLd(copy: SiteCopy, portrait?: string) {
  const t = copyReader(copy);
  const cv = cvWithWords(t);
  const url = `${SITE_URL}${CV_PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": `${url}#cv`,
      url,
      name: fillIn(t("jsonld.cv.name"), { name: t("meta.site.author") }),
      description: t("meta.cv.description"),
      inLanguage: "en",
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: {
        "@context": "https://schema.org",
        ...personJsonLd(copy, {
          ...(portrait ? { image: portrait } : {}),
          worksFor: [
            { "@id": ORGANIZATION_ID },
            ...cv.experience.filter((job) => job.organisation && !isYear(job.to)).map((job) => ({ "@type": "Organization", name: job.organisation })),
          ],
          hasOccupation: cv.experience.map((job) => ({
            "@type": "Role",
            roleName: job.title,
            startDate: job.from,
            ...(isYear(job.to) ? { endDate: job.to } : {}),
            hasOccupation: { "@type": "Occupation", name: job.title },
            ...(job.organisation ? { memberOf: { "@type": "Organization", name: job.organisation } } : {}),
          })),
          alumniOf: cv.education.map((q) => ({ "@type": "CollegeOrUniversity", name: q.school })),
          hasCredential: cv.education.map((q) => ({
            "@type": "EducationalOccupationalCredential",
            name: q.award,
            recognizedBy: { "@type": "CollegeOrUniversity", name: q.school },
          })),
        }),
      },
    },
    breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.cv"), path: CV_PATH }]),
  ];
}

/** The Work page: the case studies and the other work, as one list by her. */
export function workIndexJsonLd(copy: SiteCopy, extra: readonly WorkEntry[] = []) {
  const t = copyReader(copy);
  const items = [
    ...projects.map((project) => ({ name: t(projectKey(project.id, "name")), url: `${SITE_URL}${workUrl(project)}` })),
    ...entriesWithWords(t, { extra }).map((entry) => ({ name: entry.name, url: `${SITE_URL}${entryUrl(entry)}` })),
  ];
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE_URL}${WORK_PATH}#collection`,
      url: `${SITE_URL}${WORK_PATH}`,
      name: fillIn(t("jsonld.work.name"), { name: t("meta.site.author") }),
      inLanguage: "en",
      isPartOf: { "@id": WEBSITE_ID },
      author: { "@id": PERSON_ID },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: item.url })),
      },
    },
    breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.work"), path: WORK_PATH }]),
  ];
}

/** A case study's work, as its page shows it, for its structured data. */
export type StudyFacts = {
  /** Its case study's address on the site, e.g. "/work/starboard". */
  path: string;
  name: string;
  /** Its hook or its line: what it is, in a sentence. */
  description: string;
  /** What kind of thing it is, as the study's card says ("Event website"). */
  kind?: string;
  /** When it was made, as the study's card says; given only when it is a year. */
  year?: string;
  /** The live work, which the study links out to. */
  site?: string;
  /** The id the work's own site gives it in its structured data
   *  (ProjectSite.graphId), so the two sites' graphs name one thing. */
  about?: string;
  /** Its pictures, as the study shows them. */
  pictures: readonly ProjectShot[];
};

/** A picture of the work at its full address: Notion's at a share card's width, or the file. */
const pictureAddress = (shot: ProjectShot) => `${SITE_URL}${shot.remote ? sizedMedia(shot.src, 1280) : encodeURI(shot.src)}`;

/**
 * A case study (/work/<id>): the piece of work it tells of, made by her, with
 * the facts its card gives, and the trail to it from the Work page. So a
 * search engine or an assistant reading the page knows which work it is about
 * and whose it is, as the person's graph (structuredData) says who she is.
 * Client work gets none (src/components/case-study/study.tsx): its page is
 * kept out of search, and its client named on the page alone.
 */
export function studyJsonLd(copy: SiteCopy, work: StudyFacts) {
  const t = copyReader(copy);
  const url = `${SITE_URL}${work.path}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "@id": `${url}#work`,
      name: work.name,
      description: work.description,
      url,
      mainEntityOfPage: url,
      creator: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
      ...(work.kind ? { genre: work.kind } : {}),
      ...(work.year && isYear(work.year.trim()) ? { dateCreated: work.year.trim() } : {}),
      ...(work.pictures.length ? { image: work.pictures.map(pictureAddress) } : {}),
      // the work's own website names it as nothing else does
      ...(work.site ? { sameAs: [work.site] } : {}),
      // what the case study is about, as the work's own site describes it
      ...(work.about ? { about: { "@id": work.about } } : {}),
      inLanguage: "en",
    },
    breadcrumbJsonLd(copy, [
      { name: t("jsonld.crumb.work"), path: WORK_PATH },
      { name: work.name, path: work.path },
    ]),
  ];
}

/**
 * The Art page as a collection of her artworks: the image-making as artworks
 * by her. That is the pictures set on the Image-making row in Notion when it
 * has some (src/lib/content/art-pictures.ts), else the site's own drawings.
 * The drawn plates are ornament and claim nothing. `uploaded`: those
 * pictures. `elsewhere`: the addresses
 * of her art off this site (her YouTube, her Etsy shop: src/lib/site/art.ts),
 * given as the page's related links. `withDrawings`: false when Notion takes
 * Image-making off the page, which then claims no artworks.
 */
export function artJsonLd(
  copy: SiteCopy,
  {
    uploaded = [],
    elsewhere = [],
    withDrawings = true,
  }: { uploaded?: readonly { desktop: { src: string }; caption: string; alt: string }[]; elsewhere?: readonly string[]; withDrawings?: boolean } = {},
) {
  const t = copyReader(copy);
  const url = `${SITE_URL}${ART_PATH}`;
  const works = !withDrawings
    ? []
    : uploaded.length
    ? uploaded.map((art) => ({ name: art.caption || art.alt, description: art.alt, image: `${SITE_URL}${sizedMedia(art.desktop.src, 1280)}` }))
    : drawingsWithWords(t).map((drawing) => ({ name: drawing.caption, description: drawing.alt, image: `${SITE_URL}${encodeURI(drawing.src)}` }));
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${url}#collection`,
      url,
      name: fillIn(t("jsonld.art.name"), { name: t("meta.site.author") }),
      inLanguage: "en",
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": PERSON_ID },
      ...(elsewhere.length ? { relatedLink: [...elsewhere] } : {}),
      ...(works.length
        ? {
            hasPart: works.map((work) => ({
              "@type": "VisualArtwork",
              ...work,
              artform: t("jsonld.art.form"),
              artMedium: t("jsonld.art.medium"),
              creator: { "@id": PERSON_ID },
            })),
          }
        : {}),
    },
    breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.art"), path: ART_PATH }]),
  ];
}

/** Megan, as every page's structured data describes her. `extra` lets the CV
 *  add employers and education, and the pages her portrait from Notion
 *  (`image`, src/lib/site/author.ts). */
export function personJsonLd(copy: SiteCopy, extra: Record<string, unknown> = {}) {
  const t = copyReader(copy);
  const person = personWithWords(t);
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: t("meta.site.author"),
    givenName: PERSON.givenName,
    additionalName: PERSON.additionalName,
    familyName: PERSON.familyName,
    alternateName: commaList(t("jsonld.person.alternateNames")),
    description: person.description,
    jobTitle: person.jobTitle,
    url: `${SITE_URL}${ABOUT_PATH}`,
    mainEntityOfPage: `${SITE_URL}${ABOUT_PATH}`,
    ...(PERSON.image ? { image: `${SITE_URL}${PERSON.image}` } : {}),
    email: PERSON.email,
    worksFor: { "@id": ORGANIZATION_ID },
    homeLocation: { "@type": "City", name: t("jsonld.person.locality") },
    address: { "@type": "PostalAddress", addressLocality: t("jsonld.person.locality"), addressCountry: PERSON.country },
    knowsAbout: commaList(person.knowsAbout),
    sameAs: [...SAME_AS],
    ...extra,
  };
}

/** What search engines are told about Denot, Megan and Starboard (layout.tsx).
 *  `portrait` is her picture's absolute address, when she has one. */
export function structuredData(copy: SiteCopy, portrait?: string) {
  const t = copyReader(copy);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: `${SITE_URL}/`,
        name: t("meta.site.name"),
        alternateName: t("meta.site.author"),
        description: t("jsonld.website.description"),
        inLanguage: "en",
        publisher: { "@id": ORGANIZATION_ID },
        about: { "@id": PERSON_ID },
      },
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: t("meta.site.name"),
        legalName: t("jsonld.organization.legalName"),
        description: t("jsonld.organization.description"),
        url: `${SITE_URL}/`,
        email: PERSON.email,
        founder: { "@id": PERSON_ID },
        address: { "@type": "PostalAddress", addressLocality: t("jsonld.person.locality"), addressCountry: PERSON.country },
        // the stamp, for the logo a search result or a knowledge panel shows beside the name
        logo: { "@type": "ImageObject", "@id": `${SITE_URL}/#logo`, url: `${SITE_URL}${LOGO.path}`, contentUrl: `${SITE_URL}${LOGO.path}`, width: LOGO.size, height: LOGO.size, caption: t("meta.site.name") },
        image: { "@id": `${SITE_URL}/#logo` },
        // No sameAs: github.com/maewills is her profile, not the studio's, and
        // naming it here would tell a search engine Denot and Megan are one.
      },
      personJsonLd(copy, portrait ? { image: portrait } : {}),
      // No app here. A node in this graph is on every page, so Starboard as a
      // SoftwareApplication was one on /privacy too: not what that page is
      // about, and an invalid Software App item in Search Console on every page
      // (Google asks an app for its price and its ratings, which this site
      // does not show). Starboard's own site describes the app; its case study
      // points at that node by its id (StudyFacts.about).
    ],
  };
}
