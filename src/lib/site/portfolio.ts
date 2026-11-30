/**
 * The Work page (src/app/work): everything Megan has made, by theme.
 *
 * Two kinds of thing appear on it:
 *  - the Selected Work case studies (src/data/projects.ts), each with a page
 *    of its own at /work/<id>, screenshots and the full story;
 *  - the entries below: work from her CV that has no case study yet. Each is
 *    shown in full on the Work page, at /work#<slug>.
 *
 * Every word is the fallback for a Site Copy slot (`portfolio.*`,
 * src/lib/copy/pages.ts): a ticked row in Notion replaces it.
 *
 * Rule for client work (`clientWork: true`): low key, and no figures. No
 * percentages, scores, head-counts or reach; outcomes in words only; the
 * client named once, plainly. (Checked by site.test.ts.)
 */
export interface WorkTheme {
  id: string;
  title: string;
  intro: string;
  /** The Selected Work case studies filed under this theme, by project id. */
  projects: string[];
}

export interface WorkEntry {
  /** Its lasting id: in the page's address and in its Site Copy slots, so it
   *  stays put when the work is renamed ("learn-chromebook" is now Compute
   *  with Google). */
  slug: string;
  theme: string;
  /** A drawing from the site, standing in until there are real pictures. */
  image: string;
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
    projects: ["starboard", "deadgoodclub", "repothem", "wagscouts"],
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
    projects: ["jungrdryas"],
  },
  {
    id: "public",
    title: "Public and community",
    intro: "Design for people gathering in real streets, and putting their phones down.",
    projects: ["mobilefreemondays"],
  },
];

export const ENTRIES: WorkEntry[] = [
  {
    slug: "google-retail-training",
    theme: "learning-journeys",
    image: "/ghost 1.png",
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
    slug: "how-to-puzzle-out-ai-writing",
    theme: "small-worlds",
    image: "/cat 2.png",
    name: "How to Puzzle Out AI Writing",
    tagline: "Three crosswords about the tells",
    kind: "Interactive crosswords",
    role: "Design and build",
    summary:
      "How to Puzzle Out AI Writing is a set of three interactive crosswords that teach people to recognise common signs of AI-generated writing.",
    did: ["The words", "The shapes", "The chat-back"],
    outcomes: ["The aim is to build media literacy without turning the experience into a gotcha."],
  },
  {
    slug: "oracle-cards",
    theme: "small-worlds",
    image: "/moon.png",
    name: "Oracle Cards",
    tagline: "A card pull that ends in a next step",
    kind: "AI-assisted experience",
    role: "Design and build",
    summary:
      "Oracle Cards is a playful AI-assisted oracle experience that turns reflective card pulls into focused prompts, interpretation, and next-step guidance.",
    did: ["Card pulls", "Focused prompts", "Interpretation", "Next-step guidance"],
    outcomes: ["Reflection that leaves you with something to do."],
  },
  {
    slug: "sea-buddies",
    theme: "small-worlds",
    image: "/alien1.png",
    name: "Sea-Buddies",
    tagline: "An aquarium to decorate and play in",
    kind: "Interactive toy",
    role: "Design and build",
    summary: "Sea-Buddies is an interactive aquarium that people can decorate and play in.",
    did: ["World design", "Interaction design", "Build"],
    outcomes: ["It was designed as a tiny world to enter, rather than a page to read."],
  },
  {
    slug: "world-zombie-day-london",
    theme: "public",
    image: "/pumpkin 2.png",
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

/** An entry's address: its place on the Work page. */
export const entryUrl = (entry: Pick<WorkEntry, "slug">) => `/work#${entry.slug}`;

/** Parts of this site worth a moment, listed at the foot of the Work page. */
export const ON_THIS_SITE = [
  { href: "/#work", name: "The book", note: "A page-turning book of case studies, on the home page." },
  { href: "/#experience-design", name: "Before / after", note: "A draggable slider between two moods of one page." },
  { href: "/field-notes", name: "Field Notes", note: "A blog written in Notion and drawn in the site's own style." },
];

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
  { ref: "oracle-cards", name: "Oracle Cards", summary: "A playful AI-assisted oracle experience that turns reflective card pulls into focused prompts, interpretation, and next-step guidance." },
  { ref: "sea-buddies", name: "Sea-Buddies", summary: "An interactive aquarium that people can decorate and play in." },
  { ref: "world-zombie-day-london", name: "World Zombie Day: London", summary: "A public website for London’s annual charity zombie walk." },
];
