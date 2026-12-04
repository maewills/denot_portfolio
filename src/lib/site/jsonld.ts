/**
 * Structured data for the pages about Megan: each page says which person it
 * is about, in the words of its Site Copy slots. The person herself is
 * described once, in src/lib/copy/metadata.ts (personJsonLd).
 */
import { projects, workUrl } from "@/data/projects";
import { personJsonLd } from "@/lib/copy/metadata";
import { cvWithWords, drawingsWithWords, entriesWithWords, personWithWords } from "@/lib/copy/pages";
import { copyText, fillIn, type SiteCopy, type SlotKey } from "@/lib/copy/slots";
import { ABOUT_PATH, ART_PATH, CV_PATH, FACTS_UPDATED, ORGANIZATION_ID, PERSON_ID, SITE_URL, WEBSITE_ID, WORK_PATH } from "./person";
import { sizedMedia } from "@/lib/field-notes/media-sizes";
import { entryUrl } from "./portfolio";

const reader = (copy: SiteCopy) => (key: SlotKey) => copyText(copy, key);

/** The trail from the home page down to a page. */
export function breadcrumbJsonLd(copy: SiteCopy, trail: { name: string; path: string }[]) {
  const t = reader(copy);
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
  const t = reader(copy);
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
  const t = reader(copy);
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
            ...cv.experience.filter((job) => !isYear(job.to)).map((job) => ({ "@type": "Organization", name: job.organisation })),
          ],
          hasOccupation: cv.experience.map((job) => ({
            "@type": "Role",
            roleName: job.title,
            startDate: job.from,
            ...(isYear(job.to) ? { endDate: job.to } : {}),
            hasOccupation: { "@type": "Occupation", name: job.title },
            memberOf: { "@type": "Organization", name: job.organisation },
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
export function workIndexJsonLd(copy: SiteCopy) {
  const t = reader(copy);
  const items = [
    ...projects.map((project) => ({ name: t(`book.project.${project.id}.name`), url: `${SITE_URL}${workUrl(project)}` })),
    ...entriesWithWords(t).map((entry) => ({ name: entry.name, url: `${SITE_URL}${entryUrl(entry)}` })),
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

/** The Art page: the drawings as artworks by her. The drawn plates are ornament and claim nothing. */
export function artJsonLd(copy: SiteCopy, more: readonly { desktop: { src: string }; caption: string; alt: string }[] = []) {
  const t = reader(copy);
  const url = `${SITE_URL}${ART_PATH}`;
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
      hasPart: drawingsWithWords(t).map((drawing) => ({
        "@type": "VisualArtwork",
        name: drawing.caption,
        description: drawing.alt,
        image: `${SITE_URL}${encodeURI(drawing.src)}`,
        artform: t("jsonld.art.form"),
        artMedium: t("jsonld.art.medium"),
        creator: { "@id": PERSON_ID },
      })).concat(
        // more image-making, set in Notion (src/lib/site/art-pictures.ts)
        more.map((art) => ({
          "@type": "VisualArtwork",
          name: art.caption || art.alt,
          description: art.alt,
          image: `${SITE_URL}${sizedMedia(art.desktop.src, 1280)}`,
          artform: t("jsonld.art.form"),
          artMedium: t("jsonld.art.medium"),
          creator: { "@id": PERSON_ID },
        })),
      ),
    },
    breadcrumbJsonLd(copy, [{ name: t("jsonld.crumb.art"), path: ART_PATH }]),
  ];
}
