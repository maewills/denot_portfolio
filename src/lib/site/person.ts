/**
 * Package `site`, step 1 of the words' path (docs/architecture.md): the code's facts and fallback words.
 *
 * Who Megan Aileen Williams is, as the site says it.
 *
 * Search engines and AI assistants recognise a person from facts stated the
 * same way in many places. So her name, roles, bio and profile links are
 * written once, here, and the About page, the CV, the link-in-bio page, every
 * page's structured data, the share card and /llms.txt all read them.
 *
 * Like every word on the site, these are the fallback for Site Copy slots
 * (`profile.*`, src/lib/copy/profile.ts): a ticked row in Notion replaces them.
 * The addresses, ids and handles are not words and stay here.
 *
 * Privacy rule: `email` is the only address the site ever shows. Never add a
 * personal address, a phone number, a street address or a date of birth.
 */
import { SITE_URL } from "@/lib/site-url";
import type { IconName } from "./icons";

/** Stable ids other structured data points at. Never change these. */
export const PERSON_ID = `${SITE_URL}/#megan-williams`;
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
/** The id Starboard's own site gives the app (a MobileApplication there); its
 *  case study names the app by it (ProjectSite.graphId). */
export const STARBOARD_ID = "https://www.starboardmanifest.com/#app";

export const ABOUT_PATH = "/about";
export const CV_PATH = "/cv";
export const WORK_PATH = "/work";
export const ART_PATH = "/art";
export const LINKS_PATH = "/links";

export type Facet = {
  role: string;
  heading: string;
  body: string[];
  /** Where this role is shown in full; without it the facet has no link, and
   *  its `more` (still a slot, for when it has one again) is not shown. The
   *  CV is linked from the footer alone. */
  href?: string;
  more: string;
};

export type Question = {
  q: string;
  a: string;
};

/**
 * A portrait, as a path under /public (for example "/megan-aileen-williams.jpg",
 * square, at least 1200px). Use the same photo as on LinkedIn. Left empty,
 * the pages and the structured data simply go without.
 */
const PORTRAIT: string = "";

export const PERSON = {
  name: "Megan Aileen Williams",
  givenName: "Megan",
  additionalName: "Aileen",
  familyName: "Williams",
  handle: "@maewills",
  city: "London",
  country: "GB",
  email: "hello@denot.app",
  image: PORTRAIT,
  /** The four words the site is built to be found for, in this order. */
  roles: ["Founder", "Builder", "Designer", "Artist"],
  jobTitle: "Product, UX and Web Designer",
  /** One sentence, third person: the line a search result or an AI answer shows. */
  description:
    "Megan Aileen Williams is a London-based product, UX and web designer, founder, builder and artist. She founded the studio Denot, the vision board app Starboard Manifest and The Dead Good Club.",
  /** The same, short enough for a bio line. */
  tagline: "Product, UX and web designer in London. Founder of Denot, Starboard Manifest and The Dead Good Club.",
  /** What she knows about, as a comma-separated list. */
  knowsAbout:
    "Product design, UX design, Web design, Digital experience design, Learning experience design, Service and journey mapping, Design systems, Content systems, AI-assisted product development, Responsible AI, Media literacy, Lifecycle communication",
  /** The four words, each with what stands behind it. */
  facets: [
    {
      role: "Founder",
      heading: "Denot, Starboard Manifest and The Dead Good Club",
      body: [
        "Megan founded Denot, her one-person London studio, under the motto “AppCraft for the Strange”.",
        "She is founder and product designer of Starboard Manifest, a daily vision board app, and founder and director of The Dead Good Club CIC, which explores AI ethics, media literacy and attention health.",
      ],
      href: WORK_PATH,
      more: "See the work",
    },
    {
      role: "Builder",
      heading: "From first framing to shipped product",
      body: [
        "She designs, builds and ships her own work in Next.js, React and TypeScript, for iOS, Android and the web. Starboard went from idea to launch in six months, made by her alone.",
        "She builds with AI as part of the process, through agentic workflows with a human in the loop, and cares most about what happens after the demo: adoption, quality and maintenance.",
      ],
      href: "/work/starboard",
      more: "Read the Starboard case study",
    },
    {
      role: "Designer",
      heading: "Product, UX and web design",
      body: [
        "From 2021 to 2026 she was Digital Experience Designer and Enablement Lead at Quadmark, working for Google across Waymo, Chromebook, Made by Google and Google Retail Training.",
        "Before that she spent ten years as a digital product designer and transformation lead, with organisations including Mastercard, Unilever, Coca-Cola, Diageo and PwC.",
      ],
      more: "Read the CV",
    },
    {
      role: "Artist",
      heading: "Dance, image-making and world-building",
      body: [
        "Megan trained as a dancer, with a BFA in Dance from Cornish College of the Arts in Seattle, and worked as a ballet dancer, dance teacher and assistant director of a modern dance company.",
        "Today her art is in the worlds she makes: the drawings on this site, a work of historical nautical fiction, and World Zombie Day: London.",
      ],
      href: ART_PATH,
      more: "See her art",
    },
  ] satisfies Facet[] as Facet[],
  /**
   * Plain questions, plainly answered, in sentences that stand on their own.
   * Shown on the About page and repeated in /llms.txt: this is the form an AI
   * assistant can lift an answer from.
   */
  questions: [
    {
      q: "Who is Megan Aileen Williams?",
      a: "Megan Aileen Williams is a London-based product, UX and web designer, founder, builder and artist. She founded the studio Denot, the vision board app Starboard Manifest and The Dead Good Club.",
    },
    {
      q: "What does Megan Aileen Williams do?",
      a: "Megan Aileen Williams designs and builds digital experiences: websites, products, learning journeys and small worlds with a clear point of view. Her work brings together UX design, content systems, learning design, analytics, lifecycle communication and AI-assisted product building.",
    },
    {
      q: "What is Denot?",
      a: "Denot is Megan Aileen Williams's one-person design and development studio in London. Its motto is “AppCraft for the Strange”, and it makes custom apps, story-led websites and digital worlds.",
    },
    {
      q: "What is Starboard Manifest?",
      a: "Starboard Manifest is a daily vision board and ritual app for iOS, Android and the web. Megan Aileen Williams designed, built and shipped it on her own in six months.",
    },
    {
      q: "What is The Dead Good Club?",
      a: "The Dead Good Club is a community interest company founded and directed by Megan Aileen Williams. It explores AI ethics, media literacy and attention health through tools such as interactive crosswords that teach people to recognise AI-generated writing.",
    },
    {
      q: "How can I contact Megan Aileen Williams?",
      a: "Email hello@denot.app, or message @maewills on LinkedIn.",
    },
  ] satisfies Question[] as Question[],
};

export type PersonWords = Pick<typeof PERSON, "roles" | "jobTitle" | "description" | "tagline" | "knowsAbout" | "facets" | "questions">;

export type Profile = {
  /** A short key, sent with social_clicked as `network`, and the name of
   *  its mark (src/components/SocialIcon.tsx). */
  id: IconName;
  href: string;
  /** The three she posts on: in the About page's box of ways to reach her,
   *  and the "Follow" buttons under a field note (FollowBlock.tsx). */
  primary?: boolean;
  label: string;
  handle: string;
  note: string;
};

/**
 * Her official profiles, most important first. Every one should name her the
 * same way and link back to denot.app/about. The order here is the order
 * everywhere: structured data (`sameAs`), About, CV, footer, /links.
 */
export const PROFILES: readonly Profile[] = [
  {
    id: "github",
    href: "https://github.com/maewills",
    primary: true,
    label: "GitHub",
    handle: "maewills",
    note: "Code, experiments and things built in the open",
  },
  {
    id: "linkedin",
    href: "https://www.linkedin.com/in/maewills/",
    primary: true,
    label: "LinkedIn",
    handle: "in/maewills",
    note: "Career, recommendations and longer posts",
  },
  {
    id: "threads",
    href: "https://www.threads.com/@maewills",
    primary: true,
    label: "Threads",
    // no "@": Threads' mark beside it is one already
    handle: "maewills",
    note: "Work in progress and passing thoughts",
  },
  {
    id: "bluesky",
    href: "https://bsky.app/profile/maewills.bsky.social",
    label: "Bluesky",
    handle: "@maewills",
    note: "Design, AI and the open web",
  },
];

/**
 * Her profiles, for structured data: pages that are about her and nobody
 * else, which is what schema.org's `sameAs` means. Starboard's website is
 * about the app, not about her: it is tied to her as the app's author
 * (STARBOARD_ID, the case study's `about`, src/lib/seo/jsonld.ts), and naming it here
 * would tell a search engine that she and the app are one thing.
 */
export const SAME_AS: readonly string[] = PROFILES.map((p) => p.href);

/**
 * Denot's logo, as structured data gives it to search engines: the clean
 * stamp, square and transparent (docs/brand.md), one of the files
 * `npm run brand` draws (src/lib/brand/files.ts).
 */
export const LOGO = { path: "/brand/denot-stamp.png", size: 4096 } as const;

/** When the facts on these pages were last checked. Update it when you change them. */
export const FACTS_UPDATED = "2026-11-30";
