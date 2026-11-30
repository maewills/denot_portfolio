/**
 * The one place the site says who Megan Aileen Williams is.
 *
 * Search engines and AI assistants recognise a person from facts stated the
 * same way in many places. So the name, roles, bio and profile links live
 * here once, and the About page, the CV, the link-in-bio page, every page's
 * structured data, the share card and /llms.txt all read from this file.
 * Change a fact here and it changes everywhere; then make the same change on
 * the profiles below (docs/seo.md).
 *
 * Privacy rule: `email` is the only address the site ever shows. Never add a
 * personal address, a phone number, a street address or a date of birth.
 */
import { SITE_URL } from "@/lib/notion/config";

export { SITE_URL };

/** Stable ids other structured data points at. Never change these. */
export const PERSON_ID = `${SITE_URL}/#megan-williams`;
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const STARBOARD_ID = "https://www.starboardmanifest.com/#app";

export const ABOUT_PATH = "/about";
export const CV_PATH = "/cv";
export const ART_PATH = "/art";
export const LINKS_PATH = "/links";

export const PERSON = {
  name: "Megan Aileen Williams",
  shortName: "Megan Williams",
  givenName: "Megan",
  additionalName: "Aileen",
  familyName: "Williams",
  /** Other names she is found under; each should lead back to `name`. */
  alternateNames: ["Megan Williams", "Mae Wills"],
  handle: "@maewills",
  /** The four words the site is built to be found for, in this order. */
  roles: ["Founder", "Builder", "Designer", "Artist"],
  jobTitle: "Product, UX and Web Designer",
  city: "London",
  country: "GB",
  email: "hello@denot.app",
  /** One sentence, third person: the line a search result or an AI answer shows. */
  description:
    "Megan Aileen Williams is a London-based product, UX and web designer, founder, builder and artist. She founded the studio Denot, the vision-board app Starboard and The Dead Good Club.",
  /** The same, short enough for a bio line. */
  tagline: "Product, UX and web designer in London. Founder of Denot, Starboard and The Dead Good Club.",
  /**
   * A portrait, as a path under /public (for example "/megan-aileen-williams.jpg",
   * square, at least 1200px). Use the same photo as on LinkedIn. Left empty,
   * the pages and the structured data simply go without.
   */
  image: "" as string,
  knowsAbout: [
    "Product design",
    "UX design",
    "Web design",
    "Digital experience design",
    "Learning experience design",
    "Service and journey mapping",
    "Design systems",
    "Content systems",
    "AI-assisted product development",
    "Responsible AI",
    "Media literacy",
    "Lifecycle communication",
  ],
} as const;

export const ORGANIZATION = {
  name: "Denot",
  legalName: "Denot LTD",
  slogan: "AppCraft for the Strange",
  description:
    "Denot is the London studio of Megan Aileen Williams: carefully considered apps, websites and digital worlds.",
  sameAs: ["https://github.com/guttermoon"],
} as const;

export interface Profile {
  /** A short key, sent with social_clicked as `network`. */
  id: string;
  label: string;
  handle: string;
  href: string;
  note: string;
  /** Two letters for the round badge on the link-in-bio page. */
  mark: string;
  /** The three she posts on, shown as "Follow" buttons. */
  primary?: boolean;
}

/**
 * Her official profiles, most important first. Every one should name her the
 * same way and link back to denot.app/about. The order here is the order
 * everywhere: structured data (`sameAs`), About, CV, footer, /links.
 */
export const PROFILES: readonly Profile[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    handle: "in/maewills",
    href: "https://www.linkedin.com/in/maewills/",
    note: "Career, recommendations and longer posts",
    mark: "in",
    primary: true,
  },
  {
    id: "threads",
    label: "Threads",
    handle: "@maewills",
    href: "https://www.threads.com/@maewills",
    note: "Work in progress and passing thoughts",
    mark: "Th",
    primary: true,
  },
  {
    id: "bluesky",
    label: "Bluesky",
    handle: "@maewills",
    href: "https://bsky.app/profile/maewills.bsky.social",
    note: "Design, AI and the open web",
    mark: "Bs",
    primary: true,
  },
  {
    id: "the_dots",
    label: "The Dots",
    handle: "megan-aileen-williams",
    href: "https://the-dots.com/users/megan-aileen-williams-151848",
    note: "Creative profile",
    mark: "TD",
  },
  { id: "github", label: "GitHub", handle: "guttermoon", href: "https://github.com/guttermoon", note: "Code", mark: "GH" },
];

export const PRIMARY_PROFILES = PROFILES.filter((p) => p.primary);

/** Everything that is officially hers, for structured data. */
export const SAME_AS: readonly string[] = [...PROFILES.map((p) => p.href), "https://www.starboardmanifest.com"];

const personImage = () => (PERSON.image ? { image: `${SITE_URL}${PERSON.image}` } : {});

/** The person, as every page's structured data describes her. `extra` lets the CV add employers and education. */
export function personJsonLd(extra: Record<string, unknown> = {}) {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: PERSON.name,
    givenName: PERSON.givenName,
    additionalName: PERSON.additionalName,
    familyName: PERSON.familyName,
    alternateName: [...PERSON.alternateNames],
    description: PERSON.description,
    jobTitle: PERSON.jobTitle,
    url: `${SITE_URL}${ABOUT_PATH}`,
    mainEntityOfPage: `${SITE_URL}${ABOUT_PATH}`,
    ...personImage(),
    email: PERSON.email,
    worksFor: { "@id": ORGANIZATION_ID },
    homeLocation: { "@type": "City", name: PERSON.city },
    address: { "@type": "PostalAddress", addressLocality: PERSON.city, addressCountry: PERSON.country },
    knowsAbout: [...PERSON.knowsAbout],
    sameAs: [...SAME_AS],
    ...extra,
  };
}

/** The site-wide graph every page carries: the site, the studio, the person, the app. */
export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: `${SITE_URL}/`,
        name: ORGANIZATION.name,
        alternateName: PERSON.name,
        description: `${ORGANIZATION.slogan}. ${ORGANIZATION.description}`,
        inLanguage: "en",
        publisher: { "@id": ORGANIZATION_ID },
        about: { "@id": PERSON_ID },
      },
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: ORGANIZATION.name,
        legalName: ORGANIZATION.legalName,
        slogan: ORGANIZATION.slogan,
        description: ORGANIZATION.description,
        url: `${SITE_URL}/`,
        email: PERSON.email,
        founder: { "@id": PERSON_ID },
        address: { "@type": "PostalAddress", addressLocality: PERSON.city, addressCountry: PERSON.country },
        sameAs: [...ORGANIZATION.sameAs],
      },
      personJsonLd(),
      {
        "@type": "SoftwareApplication",
        "@id": STARBOARD_ID,
        name: "Starboard Daily Vision Board",
        alternateName: "Starboard Manifest",
        url: "https://www.starboardmanifest.com",
        applicationCategory: "LifestyleApplication",
        operatingSystem: "iOS, Android, Web",
        author: { "@id": PERSON_ID },
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

/** The trail from the home page down to a page. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: ORGANIZATION.name, path: "/" }, ...trail].map((step, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: step.name,
      item: `${SITE_URL}${step.path}`,
    })),
  };
}

/** When the facts on these pages were last checked. Update it when you change them. */
export const FACTS_UPDATED = "2026-11-30";

/**
 * Plain questions, plainly answered, in sentences that stand on their own.
 * Shown on the About page and repeated in /llms.txt: this is the form an AI
 * assistant can lift an answer from.
 */
export const QUESTIONS: readonly { q: string; a: string }[] = [
  { q: "Who is Megan Aileen Williams?", a: PERSON.description },
  {
    q: "What does Megan Aileen Williams do?",
    a: "Megan Aileen Williams designs and builds digital experiences: websites, products, learning journeys and small worlds with a clear point of view. Her work brings together UX design, content systems, learning design, analytics, lifecycle communication and AI-assisted product building.",
  },
  {
    q: "What is Denot?",
    a: "Denot is Megan Aileen Williams's one-person design and development studio in London. Its motto is “AppCraft for the Strange”, and it makes custom apps, story-led websites and digital worlds.",
  },
  {
    q: "What is Starboard?",
    a: "Starboard Daily Vision Board is a vision-board and ritual app for iOS, Android and the web. Megan Aileen Williams designed, built and shipped it on her own in six months.",
  },
  {
    q: "What is The Dead Good Club?",
    a: "The Dead Good Club is a community interest company founded and directed by Megan Aileen Williams. It explores AI ethics, media literacy and attention health through tools such as interactive crosswords that teach people to recognise AI-generated writing.",
  },
  {
    q: "Is Megan Williams the same person as Mae Wills?",
    a: "Yes. Megan Aileen Williams is also known as Megan Williams and as Mae Wills, and posts as @maewills on LinkedIn, Threads and Bluesky.",
  },
  {
    q: "How can I contact Megan Aileen Williams?",
    a: `Email ${PERSON.email}, or message @maewills on LinkedIn.`,
  },
];

/** The About page: a profile page whose subject is the person above. */
export function profilePageJsonLd() {
  const url = `${SITE_URL}${ABOUT_PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": `${url}#profile`,
      url,
      name: `About ${PERSON.name}`,
      description: PERSON.description,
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
      mainEntity: QUESTIONS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
    breadcrumbJsonLd([{ name: PERSON.name, path: ABOUT_PATH }]),
  ];
}
