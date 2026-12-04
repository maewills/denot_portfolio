/**
 * The Work page (src/app/work): everything Megan has made, by theme.
 *
 * Every piece of work on it has a case study of its own, at /work/<id>:
 *  - the Selected Work case studies (src/data/projects.ts): a page in the
 *    home page's book too, and the long story (problem, decisions, proof);
 *  - the entries below: the rest of the work from her CV, told shorter (what
 *    it is, what she did, what came of it) by EntryStudyContent
 *    (src/components/case-study). Each is a plate on the Work page as well,
 *    at /work#<slug>, that leads to its case study, and, where it is also
 *    written up in Field Notes (`caseStudy`), to that note under its pictures.
 *
 * Every word is the fallback for a Site Copy slot (`portfolio.*`,
 * src/lib/copy/pages.ts): a ticked row in Notion replaces it. A work's own
 * Work row in Notion can set its name, kind, line, role, client, link and
 * theme too, over both (./work-words.ts).
 *
 * Rule for client work (`clientWork: true`): low key, and no figures. No
 * percentages, scores, head-counts or reach; outcomes in words only; the
 * client named once, plainly. Its case study's title and share card name no
 * client, and search engines are asked to leave it out of their results
 * (src/lib/copy/metadata.ts). (Checked by site.test.ts.)
 */
export interface WorkTheme {
  id: string;
  title: string;
  intro: string;
  /** The Selected Work case studies filed under this theme, by project id. */
  projects: string[];
}

import { findNote, noteUrl } from "@/lib/field-notes/select";
import type { FieldNote } from "@/lib/notion/posts";
import type { ProjectShot } from "@/types";
import type { Device } from "./shots";

export { DEVICES, type Device } from "./shots";

/** Where a piece of work lives, when it can be visited. */
export interface WorkSite {
  url: string;
  /** How the link names it, after "Visit". */
  label: string;
}

export interface WorkEntry {
  /** Its lasting id: in the page's address and in its Site Copy slots, so it
   *  stays put when the work is renamed ("learn-chromebook" is now Compute
   *  with Google). */
  slug: string;
  theme: string;
  /** A drawing from the site, standing in while the work has no pictures. */
  image: string;
  /**
   * Real pictures of the work, a file under public/ for each screen: shown in
   * the book's browser and phone frames, as a case study's are. A picture
   * uploaded to the work's row in Notion (Desktop Image, Mobile Image), or to
   * the Image of the screen's Site Copy row
   * (`portfolio.entry.<slug>.shot.desktop` or `.phone`), takes the place of
   * the file, or fills a frame that has none (./shots.ts).
   */
  shots?: Partial<Record<Device, ProjectShot>>;
  /** Whose pictures they are, when they are not hers ("Image: Waymo"). */
  credit?: string;
  /** The live work, linked from its plate. */
  site?: WorkSite;
  /**
   * Its case study, written up as a Field Note: the note's Slug in Notion.
   * The plate links to it under its pictures while the note is live
   * (caseStudyUrl): a note unticked or dated ahead leaves no dead link. If
   * the note's Slug changes in Notion, change it here too.
   */
  caseStudy?: string;
  clientWork?: boolean;
  name: string;
  tagline: string;
  /** What kind of thing it is, in two or three words. */
  kind: string;
  role: string;
  /** Who it was for, when it was not her own. */
  client?: string;
  /** One or two sentences: what it is and what she did. */
  summary: string;
  /** What she did, as a short list. */
  did: string[];
  /** What came of it, in words. */
  outcomes: string[];
}

export const THEMES: WorkTheme[] = [
  {
    id: "zero-to-one",
    title: "Zero-to-one products",
    intro: "From a blank page to something shipped: strategy, design, build and measurement.",
    projects: ["starboard", "deadgoodclub", "mobilefreemondays", "repothem"],
  },
  {
    id: "learning-journeys",
    title: "Learning journeys at scale",
    intro: "Journeys, dialogue and systems that help large groups of people learn, and keep going.",
    projects: [],
  },
  {
    id: "small-worlds",
    title: "Small worlds and play",
    intro: "Tiny places to enter rather than pages to read.",
    projects: ["sea-buddies", "how-to-puzzle-out-ai-writing"],
  },
  {
    id: "public",
    title: "Public and community",
    intro: "Design for people gathering in real streets, and putting their phones down.",
    projects: [],
  },
];

export const ENTRIES: WorkEntry[] = [
  {
    slug: "google-retail-training",
    theme: "learning-journeys",
    image: "/ghost 1.png",
    shots: {
      desktop: {
        src: "/work/google-retail-training-desktop.jpg",
        width: 854,
        height: 534,
        alt: "Google Retail Training's home page, with a Google Home Highlights banner and a row of new lessons headed \"What's new from Google\"",
      },
      phone: {
        src: "/work/google-retail-training-phone.jpg",
        width: 501,
        height: 1021,
        alt: "A Google Home Highlights lesson in Google Retail Training on a phone, with a Get Started button",
      },
    },
    credit: "Images: Google",
    caseStudy: "made-by-google-learning-ideas-working-experiences",
    clientWork: true,
    name: "Google Retail Training",
    tagline: "A learning programme people come back to",
    kind: "Learning programme",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Google, via Quadmark",
    summary: "I rebuilt the engagement architecture and certification pathways for Google Retail Training.",
    did: ["Engagement architecture", "Certification pathways", "Learning journeys", "Measurement"],
    outcomes: [
      "Engagement and completion both rose, and learners returned more often.",
      "The programme expanded globally after the initial launch.",
    ],
  },
  {
    slug: "waymo-learning-journeys",
    theme: "learning-journeys",
    image: "/cat 1.png",
    shots: {
      desktop: { src: "/work/waymo.jpg", width: 1600, height: 900, alt: "A white Waymo self-driving car plugged in at a charging station" },
      phone: { src: "/work/waymo-phone.jpg", width: 439, height: 952, alt: "Waymo's community page on a phone, headed \"Waymo community\", with links to Community Voices, Partners and Impact" },
    },
    credit: "Images: Waymo",
    caseStudy: "waymou-connected-learning-journey",
    clientWork: true,
    name: "Waymo learning journeys",
    tagline: "Training that answers back",
    kind: "Learning journeys",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Waymo, via Quadmark",
    summary:
      "I designed trigger-based learning journeys that replaced manual training processes with clearer, more responsive dialogue.",
    did: [
      "Trigger-based journeys for enrolment, due dates and milestones",
      "Stuck paths: overdue, incomplete and repeat journeys",
      "Dialogue design and tone of voice",
    ],
    outcomes: ["The work brought the experience into one consistent voice across the system."],
  },
  {
    slug: "learn-chromebook",
    theme: "learning-journeys",
    image: "/mummy.png",
    shots: {
      desktop: {
        src: "/work/compute-with-google-desktop.jpg",
        width: 1600,
        height: 1000,
        alt: "Compute with Google's log-in page, over a photo of staff helping a customer in a Google store",
      },
      phone: {
        src: "/work/compute-with-google-phone.jpg",
        width: 500,
        height: 1050,
        alt: "Compute with Google's Learn catalogue on a phone: New Content, with a lesson on Gemini on Chromebook",
      },
    },
    credit: "Images: Google",
    caseStudy: "awareness-to-ambassadorship-connected-learning-journey",
    clientWork: true,
    name: "Compute with Google",
    tagline: "The learner's journey, progress and comms",
    kind: "Learning platform",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Google, via Quadmark",
    summary:
      "A learning platform for retail and support staff, known as Learn Chromebook until it was renamed. I designed the user journey, the way progress is tracked and shown, and the comms strategy that carries people through it.",
    did: [
      "The user journey, from onboarding to offboarding",
      "Progress: how people track what they have learned and earned",
      "Comms strategy across notifications, email, community and help desk support, with a style guide and workflows",
    ],
    outcomes: ["The style guide and workflows enabled other people to produce the next messages and experiences consistently."],
  },
  {
    slug: "oracle-cards",
    theme: "small-worlds",
    image: "/moon.png",
    shots: {
      desktop: { src: "/work/oracle.jpg", width: 1440, height: 900, alt: "The Sailor's Oracle: a Draw your card button above a deck of illustrated cards, among them Two Swallows, Anchor, Nautical Star and Shellback Turtle" },
      phone: { src: "/work/oracle-phone.jpg", width: 438, height: 952, alt: "The Sailor's Oracle on a phone: the Golden Dragon card, for power and expansion, above its reading" },
    },
    site: { url: "https://oracle.starboardmanifest.com/", label: "oracle.starboardmanifest.com" },
    name: "The Sailor's Oracle",
    tagline: "Sixteen cards from sailor tattoo lore",
    kind: "Oracle deck",
    role: "Design and build",
    summary:
      "The Sailor's Oracle is a sixteen-card nautical oracle deck, part of Starboard. Each card is drawn from sailor tattoo lore: pause, pick the one that calls to you, and read what the sea has to say.",
    did: ["The sixteen cards and their readings", "Drawing a card, or browsing the whole deck", "Design and build"],
    outcomes: ["A pause in the day that leaves you with something to think about."],
  },
  {
    slug: "world-zombie-day-london",
    theme: "public",
    image: "/pumpkin 2.png",
    shots: {
      desktop: { src: "/work/world-zombie-day-desktop.jpg", width: 1440, height: 900, alt: "World Zombie Day: London, the home page: Saturday 9 October 2027, with Register and Donate buttons" },
      phone: { src: "/work/world-zombie-day-phone.jpg", width: 440, height: 950, alt: "World Zombie Day: London on a phone: the Donate page, with a Donate today button and where the money goes" },
    },
    site: { url: "https://worldzombieday.co.uk/", label: "worldzombieday.co.uk" },
    name: "World Zombie Day: London",
    tagline: "The website for London’s annual charity zombie walk",
    kind: "Event website",
    role: "Web design",
    summary: "World Zombie Day: London is a public website for London’s annual charity zombie walk.",
    did: ["Registration", "Access information", "A confidential meeting point", "Fundraising for The Dead Good Club"],
    outcomes: [
      "The site supported registration, access information, a confidential meeting point, and fundraising for The Dead Good Club.",
    ],
  },
];

/** An entry's case study: its page of its own, beside the Selected Work's. */
export const entryUrl = (entry: Pick<WorkEntry, "slug">) => `/work/${entry.slug}`;

/** The entry with this slug, if there is one. */
export const findEntry = (slug: string) => ENTRIES.find((entry) => entry.slug === slug);

/** The address of an entry's case study, while its Field Note is live; else
 *  nothing, so the plate never links to a missing page. */
export function caseStudyUrl(entry: Pick<WorkEntry, "caseStudy">, notes: FieldNote[], now: Date = new Date()): string | undefined {
  const note = entry.caseStudy ? findNote(notes, entry.caseStudy, now) : undefined;
  return note ? noteUrl(note) : undefined;
}

/**
 * The CV's "Selected work", in her order: a case study by its project id, or
 * an entry above by its slug. Each has the CV's own short description.
 */
export const CV_WORK: { ref: string; name: string; summary: string }[] = [
  { ref: "google-retail-training", name: "Google Retail Training", summary: "I rebuilt the engagement architecture and certification pathways for Google Retail Training." },
  { ref: "waymo-learning-journeys", name: "Waymo learning journeys", summary: "I designed trigger-based learning journeys that replaced manual training processes with clearer, more responsive dialogue." },
  { ref: "learn-chromebook", name: "Compute with Google", summary: "I designed the user journey, progress and comms strategy for a learning platform for retail and support staff, formerly Learn Chromebook." },
  { ref: "starboard", name: "Starboard Daily Vision Board App", summary: "A vision-board and ritual app for iOS, Android, and web. I designed, built, and shipped the product solo in six months." },
  { ref: "deadgoodclub", name: "The Dead Good Club", summary: "A project exploring AI ethics, media literacy, and attention health. I created the brand, website, Brevo chatbot, Ghost Mode, and live tools including Sea-Buddies and interactive AI-writing crosswords." },
  { ref: "how-to-puzzle-out-ai-writing", name: "How to Puzzle Out AI Writing", summary: "A set of three interactive crosswords that teach people to recognise common signs of AI-generated writing." },
  { ref: "oracle-cards", name: "The Sailor's Oracle", summary: "A sixteen-card nautical oracle deck drawn from sailor tattoo lore, part of Starboard." },
  { ref: "sea-buddies", name: "Sea-Buddies", summary: "An interactive aquarium that people can decorate and play in." },
  { ref: "world-zombie-day-london", name: "World Zombie Day: London", summary: "A public website for London’s annual charity zombie walk." },
];
