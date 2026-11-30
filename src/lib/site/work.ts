/**
 * The portfolio: nine projects, each with a page of its own (/work/<slug>).
 * The Work page, the CV's "Selected work", the home page's book and
 * /llms.txt all read from this list.
 *
 * The words are Megan's, from her CV and the site's earlier case studies.
 *
 * Rule for client work (`clientWork: true`): low key, and no figures. No
 * percentages, scores, head-counts or reach; outcomes in words only; the
 * client named once, plainly. (Checked by work.test.ts.)
 *
 * To add pictures to a project: put the files in public/work/<slug>/ and
 * list them in its `media`, each with alt text and a caption.
 */
import type { Project } from "@/types";
import { breadcrumbJsonLd, ORGANIZATION_ID, PERSON, PERSON_ID, SITE_URL, STARBOARD_ID, WEBSITE_ID } from "./person";

export const WORK_PATH = "/work";

export interface WorkTheme {
  id: string;
  title: string;
  intro: string;
}

export const THEMES: readonly WorkTheme[] = [
  {
    id: "learning-journeys",
    title: "Learning journeys at scale",
    intro: "Journeys, dialogue and systems that help large groups of people learn, and keep going.",
  },
  {
    id: "zero-to-one",
    title: "Zero-to-one products",
    intro: "From a blank page to something shipped: strategy, design, build and measurement.",
  },
  {
    id: "small-worlds",
    title: "Small worlds and play",
    intro: "Tiny places to enter rather than pages to read.",
  },
  {
    id: "public",
    title: "Public and community",
    intro: "Design for people gathering in real streets.",
  },
];

export interface Media {
  /** A path under /public, e.g. "/work/starboard/onboarding.png". */
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface CaseStudy {
  slug: string;
  name: string;
  tagline: string;
  /** What kind of thing it is, in two or three words. */
  kind: string;
  theme: string;
  role: string;
  /** Who it was for, when it was made for someone else. */
  client?: string;
  clientWork?: boolean;
  year?: string;
  /** One or two sentences: what it is and what she did. Used on cards, the CV and share cards. */
  summary: string;
  /** Why it was needed. */
  brief?: string;
  /** What she did, as a short list. */
  did: readonly string[];
  /** Longer paragraphs, for the deeper stories. */
  story?: readonly { heading: string; body: readonly string[] }[];
  /** What came of it, in words. */
  outcomes: readonly string[];
  /** A drawing from the site, standing in until `media` has real pictures. */
  image: string;
  media?: readonly Media[];
  link?: { href: string; label: string };
  /** Its drawing in the home page's book, if it is one of the four there. */
  book?: Project["illustration"];
}

export const CASE_STUDIES: readonly CaseStudy[] = [
  {
    slug: "google-retail-training",
    name: "Google Retail Training",
    tagline: "A learning programme people come back to",
    kind: "Learning programme",
    theme: "learning-journeys",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Google, via Quadmark",
    clientWork: true,
    summary: "I rebuilt the engagement architecture and certification pathways for Google Retail Training.",
    did: ["Engagement architecture", "Certification pathways", "Learning journeys", "Measurement"],
    outcomes: [
      "Engagement and completion both rose, and learners returned more often.",
      "The programme expanded globally after the initial launch.",
    ],
    image: "/ghost 1.png",
    book: "ghost",
  },
  {
    slug: "waymo-learning-journeys",
    name: "Waymo learning journeys",
    tagline: "Training that answers back",
    kind: "Learning journeys",
    theme: "learning-journeys",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Waymo, via Quadmark",
    clientWork: true,
    summary:
      "I designed trigger-based learning journeys that replaced manual training processes with clearer, more responsive dialogue.",
    did: [
      "Trigger-based journeys for enrolment, due dates and milestones",
      "Stuck paths: overdue, incomplete and repeat journeys",
      "Dialogue design and tone of voice",
    ],
    outcomes: ["The work brought the experience into one consistent voice across the system."],
    image: "/cat 1.png",
  },
  {
    slug: "learn-chromebook",
    name: "Learn Chromebook V2",
    tagline: "Onboarding and offboarding, across every channel",
    kind: "Onboarding journeys",
    theme: "learning-journeys",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Google, via Quadmark",
    clientWork: true,
    summary:
      "I designed onboarding and offboarding journeys across notifications, email, community, and help desk support.",
    did: [
      "Onboarding and offboarding journeys",
      "Notifications, email, community and help desk support",
      "Style guide and workflows",
    ],
    outcomes: [
      "The style guide and workflows enabled other people to produce the next messages and experiences consistently.",
    ],
    image: "/mummy.png",
  },
  {
    slug: "starboard",
    name: "Starboard Daily Vision Board",
    tagline: "A vision-board and ritual app",
    kind: "App for iOS, Android and web",
    theme: "zero-to-one",
    role: "Founder and Product Designer",
    year: "2026",
    summary:
      "Starboard Daily Vision Board is a vision-board and ritual app for iOS, Android, and web. I designed, built, and shipped the product solo in six months.",
    brief:
      "Most manifestation apps are missing features or are not transferable between devices. I wanted an app I could customize and use on both desktop and mobile.",
    did: [
      "Product strategy",
      "Onboarding",
      "Tone of voice",
      "Empty states",
      "Interaction design",
      "Measurement",
      "Cross-platform delivery",
    ],
    story: [
      {
        heading: "Built to be kept",
        body: [
          "I can vibe code a prototype in hours, but I care most about what happens after the demo: adoption, quality, and maintenance.",
          "So Starboard began with a security-first product requirements document and a testing strategy, to prevent the production bugs that vibe-coded apps are known for.",
        ],
      },
      {
        heading: "Designed for returning",
        body: [
          "A vision board is only useful if you come back to it. The product is designed for the practice of returning, not just the moment of inspiration: an image library, a vision-board montage video, affirmations, and scheduled reminders.",
        ],
      },
    ],
    outcomes: [
      "Designed, built and shipped by one person in six months, on iOS, Android and the web.",
      "A clear, safe path to ship and iterate with confidence.",
    ],
    image: "/witch 3.png",
    link: { href: "https://www.starboardmanifest.com", label: "Visit Starboard" },
    book: "witch",
  },
  {
    slug: "the-dead-good-club",
    name: "The Dead Good Club",
    tagline: "Fighting brain rot",
    kind: "Community interest company",
    theme: "zero-to-one",
    role: "Founder and Director",
    year: "2026",
    summary:
      "The Dead Good Club is a project exploring AI ethics, media literacy, and attention health. I created the brand, website, Brevo chatbot, Ghost Mode, and live tools including Sea-Buddies and interactive AI-writing crosswords.",
    brief:
      "Neurodivergent communities face constant digital overload and “brain rot”, but lack structured, creative spaces that teach them how to navigate AI and digital tools mindfully, while also building real connection.",
    did: ["Brand", "Website", "Brevo chatbot", "Ghost Mode", "Live tools: Sea-Buddies and the AI-writing crosswords"],
    story: [
      {
        heading: "Tools, not lectures",
        body: [
          "The Club teaches by letting people play. How to Puzzle Out AI Writing is a set of crosswords; Sea-Buddies is an aquarium to decorate. Each is a small world to enter, built to help people meet technology critically, creatively, and together.",
        ],
      },
    ],
    outcomes: [
      "A brand, a website, a chatbot and a set of live tools, made and run by one person.",
      "The beneficiary of World Zombie Day: London’s fundraising.",
    ],
    image: "/skellington1.png",
    book: "skelington",
  },
  {
    slug: "how-to-puzzle-out-ai-writing",
    name: "How to Puzzle Out AI Writing",
    tagline: "Three crosswords about the tells",
    kind: "Interactive crosswords",
    theme: "small-worlds",
    role: "Design and build",
    summary:
      "How to Puzzle Out AI Writing is a set of three interactive crosswords that teach people to recognise common signs of AI-generated writing.",
    did: ["The words", "The shapes", "The chat-back"],
    outcomes: ["The aim is to build media literacy without turning the experience into a gotcha."],
    image: "/cat 2.png",
  },
  {
    slug: "oracle-cards",
    name: "Oracle Cards",
    tagline: "A card pull that ends in a next step",
    kind: "AI-assisted experience",
    theme: "small-worlds",
    role: "Design and build",
    summary:
      "Oracle Cards is a playful AI-assisted oracle experience that turns reflective card pulls into focused prompts, interpretation, and next-step guidance.",
    did: ["Card pulls", "Focused prompts", "Interpretation", "Next-step guidance"],
    outcomes: ["Reflection that leaves you with something to do."],
    image: "/moon.png",
  },
  {
    slug: "sea-buddies",
    name: "Sea-Buddies",
    tagline: "An aquarium to decorate and play in",
    kind: "Interactive toy",
    theme: "small-worlds",
    role: "Design and build",
    summary: "Sea-Buddies is an interactive aquarium that people can decorate and play in.",
    did: ["World design", "Interaction design", "Build"],
    outcomes: ["It was designed as a tiny world to enter, rather than a page to read."],
    image: "/alien1.png",
  },
  {
    slug: "world-zombie-day-london",
    name: "World Zombie Day: London",
    tagline: "The website for London’s annual charity zombie walk",
    kind: "Event website",
    theme: "public",
    role: "Web design",
    summary: "World Zombie Day: London is a public website for London’s annual charity zombie walk.",
    did: ["Registration", "Access information", "A confidential meeting point", "Fundraising for The Dead Good Club"],
    outcomes: [
      "The site supported registration, access information, a confidential meeting point, and fundraising for The Dead Good Club.",
    ],
    image: "/pumpkin 2.png",
    book: "pumpkin",
  },
];

export const workUrl = (study: Pick<CaseStudy, "slug">) => `${WORK_PATH}/${study.slug}`;

export const caseStudy = (slug: string) => CASE_STUDIES.find((s) => s.slug === slug);

export const studiesIn = (themeId: string) => CASE_STUDIES.filter((s) => s.theme === themeId);

export const themeOf = (study: CaseStudy) => THEMES.find((t) => t.id === study.theme)!;

/** The case study before and after this one, wrapping round. */
export function neighbours(slug: string): { previous: CaseStudy; next: CaseStudy } | undefined {
  const i = CASE_STUDIES.findIndex((s) => s.slug === slug);
  if (i < 0) return undefined;
  const n = CASE_STUDIES.length;
  return { previous: CASE_STUDIES[(i + n - 1) % n], next: CASE_STUDIES[(i + 1) % n] };
}

/** A line for search results and share cards, cut at a word. */
export function summaryLine(study: CaseStudy, max = 158): string {
  if (study.summary.length <= max) return study.summary;
  const cut = study.summary.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/**
 * The page title. A client's name stays out of titles and share cards: those
 * travel furthest, and client work is kept low key.
 */
export function pageTitle(study: CaseStudy): string {
  return study.clientWork
    ? `${study.tagline} — ${study.kind} case study by ${PERSON.name}`
    : `${study.name} — ${study.tagline} | Case study by ${PERSON.name}`;
}

/** The four in the home page's book, in its order, shaped as the book reads them. */
const BOOK_ORDER = ["starboard", "the-dead-good-club", "google-retail-training", "world-zombie-day-london"];

export const BOOK_STUDIES: readonly CaseStudy[] = BOOK_ORDER.map((slug) => caseStudy(slug)!);

export function bookProjects(): Project[] {
  return BOOK_STUDIES.map((study) => ({
    id: study.slug,
    name: study.name,
    tagline: study.tagline,
    description: study.summary,
    year: study.year ?? study.kind,
    role: study.role,
    stack: study.did.slice(0, 3),
    problem: study.brief ?? study.summary,
    approach: study.did.join(", "),
    outcomes: [...study.outcomes],
    fieldNotes: [],
    illustration: study.book ?? "moon",
  }));
}

export function workIndexJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE_URL}${WORK_PATH}#collection`,
      url: `${SITE_URL}${WORK_PATH}`,
      name: `Selected work by ${PERSON.name}`,
      inLanguage: "en",
      isPartOf: { "@id": WEBSITE_ID },
      author: { "@id": PERSON_ID },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: CASE_STUDIES.map((study, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: study.name,
          url: `${SITE_URL}${workUrl(study)}`,
        })),
      },
    },
    breadcrumbJsonLd([{ name: "Work", path: WORK_PATH }]),
  ];
}

export function caseStudyJsonLd(study: CaseStudy) {
  const url = `${SITE_URL}${workUrl(study)}`;
  const images = study.media?.length ? study.media.map((m) => `${SITE_URL}${encodeURI(m.src)}`) : undefined;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "@id": `${url}#work`,
      url,
      mainEntityOfPage: url,
      name: study.name,
      headline: `${study.name}: ${study.tagline}`,
      description: study.summary,
      genre: study.kind,
      ...(study.year ? { dateCreated: study.year } : {}),
      inLanguage: "en",
      ...(images ? { image: images } : {}),
      creator: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
      ...(study.clientWork ? {} : { publisher: { "@id": ORGANIZATION_ID } }),
      isPartOf: { "@id": `${SITE_URL}${WORK_PATH}#collection` },
      ...(study.slug === "starboard" ? { about: { "@id": STARBOARD_ID } } : {}),
    },
    breadcrumbJsonLd([
      { name: "Work", path: WORK_PATH },
      { name: study.name, path: workUrl(study) },
    ]),
  ];
}
