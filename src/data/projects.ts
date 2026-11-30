import { Project } from "@/types";

/**
 * The Selected Work projects, in the order the book shows them.
 *
 * Where the words come from:
 * - Starboard Manifest, Dead Good Club, Mobile Free Mondays and REPO THEM were
 *   written from their live sites (and REPO THEM's README). Facts, figures and
 *   quoted lines are theirs. `decisions`, `next` and the framing are editorial:
 *   check them, and check each `stack`, which the sites do not state (REPO
 *   THEM's is from its README).
 * - Sea-Buddies and How to Puzzle Out AI Writing are Dead Good Club members'
 *   gifts with no public page, so they have no `site` and no screenshots yet
 *   (their frames say "Coming soon"). Their facts are from the club's site and
 *   Megan's own summary; `year`, `stack`, `hook`, `problem`, `decisions`,
 *   `fieldNotes` and `next` are editorial: check them.
 * - HIDDEN for now (`hidden: true`): WagScouts and Jungr.Dryas. Their `hook`,
 *   `decisions`, `proof`, `next` and `shotCaption` are invented stand-ins:
 *   replace them before unhiding.
 *
 * Every word here is the fallback for a Site Copy slot (`book.project.<id>.*`,
 * src/lib/copy/projects.ts): a ticked row in Notion replaces it.
 * Screenshots live in public/work (see ProjectShot in src/types). A project
 * with a `site` links out to it.
 */
const everyProject: Project[] = [
  {
    id: "starboard",
    name: "Starboard Manifest",
    tagline: "Daily Vision Board App",
    hook: "A vision board you replay every day, not one you make once and forget.",
    description: "Starboard is a vision board app that turns your images into daily video montages with healing-frequency audio and gentle reminders. It is live on iOS, Android and the web, with a free-forever plan.",
    year: "2026",
    role: "Founder, Design + Development",
    stack: [
      "React",
      "TypeScript",
      "Next.js",
      "PostgreSQL",
    ],
    problem: "Ideas land everywhere: screenshots, saved images, quotes, notes. They end up lost in camera rolls and folders, and a vision board made once is rarely looked at again. Most apps help you make the board. Almost none help you come back to it.",
    approach: "Designed and built the whole product, from brand to app stores: a reusable image library, boards that play as short video montages, and affirmations that return as reminders at the moment you choose.",
    decisions: [
      "Boards that move: images become a short montage with text and music, because a board you replay becomes a habit and a board you file does not.",
      "Reminders over streaks: affirmations have no character limit and come back when you set them, with no guilt mechanics.",
      "A free plan worth using: three boards, fifty images and three reminders, private by default.",
    ],
    proof: { figure: "3", caption: "platforms at launch (iOS, Android and the web), with a free-forever plan" },
    outcomes: [
      "Live on iOS, Android and the web, with Free, Annual ($33 a year) and Lifetime ($69 once) plans.",
      "A three-step loop of gather, build and revisit that turns a one-off collage into a daily practice.",
      "Privacy by default: private boards, first-party analytics only, and no tracking across other apps or sites.",
    ],
    fieldNotes: [
      "Repetition strengthens attention, and attention shapes behavior. The product is built around that one sentence.",
      "Security and testing were planned before the first screen, which is why shipping to three platforms stayed calm.",
      "The demo loads nothing from a third party until you press play.",
    ],
    next: "More montage templates, and shareable boards that keep the privacy defaults intact.",
    shotCaption: "the home screen on web and phone",
    site: { url: "https://www.starboardmanifest.com/", label: "starboardmanifest.com" },
    shots: {
      desktop: { src: "/work/starboard-desktop.jpg", alt: "Starboard Manifest: the home page, headed \"Your vision board, replayed daily\"", width: 1440, height: 900 },
      phone: { src: "/work/starboard-phone.jpg", alt: "Starboard Manifest: the home page on a phone", width: 780, height: 1688 },
    },
    illustration: "witch",
  },
  {
    id: "deadgoodclub",
    name: "Dead Good Club",
    tagline: "Reclaim your brain",
    hook: "A pro-human club for people who love horror and want their attention back.",
    description: "The Dead Good Club is a not-for-profit periodical and community on AI ethics, media literacy and the art of staying human. Born from World Zombie Day: London, it is a modern-day athenaeum for outsiders who love horror culture.",
    year: "2023",
    role: "Product + Frontend",
    stack: [
      "Next.js",
      "TypeScript",
      "Postgres",
      "Radix UI",
    ],
    problem: "Brain rot and doom scrolling aren't a personal failing. They are the result of systems built to profit from attention, and the people hit hardest are often the ones whose brains were already wired differently. There was nowhere to learn AI and media literacy that felt like it was made for them.",
    approach: "Built the club its home as a periodical: a manifesto, a library of AI and media-literacy resources, a community, memberships and events, all in the voice of a mid-century horror magazine.",
    decisions: [
      "Pro-human, not anti-AI: the stance is stated on the first screen, so nobody mistakes it for a scare campaign.",
      "Print-era craft for a screen-era problem: mail-order coupons, special editions and an Easy Eyes mode make slow reading the default.",
      "Every project funds the next: profits are reinvested, so memberships, events and campaigns serve one mission.",
    ],
    proof: { figure: "3", caption: "free resources for every new member: an AI and water-use infographic, AI-writing crosswords and a Mobile Free Mondays pack" },
    outcomes: [
      "A live periodical with a manifesto, a library, a community, memberships and events.",
      "Ghost Mode: a weekly window of phone-free, live co-working where nothing can reach you.",
      "Two campaigns under one roof: Mobile Free Mondays, and the annual World Zombie Day walk through central London.",
    ],
    fieldNotes: [
      "The outcome we're after is not fear of technology. It is the confidence to use it knowingly and refuse it deliberately.",
      "We seek to uplift the user, not the tool.",
      "World Zombie Day is the purest version of the idea: collective permission to be strange in daylight.",
    ],
    next: "Therapy with a Zombie interviews with technologists and creatives, and the Dead Good Awards for young makers of practical effects, costume, film and sound.",
    shotCaption: "the front page",
    site: { url: "https://deadgoodclub.com/", label: "deadgoodclub.com" },
    shots: {
      desktop: { src: "/work/deadgoodclub-desktop.jpg", alt: "The Dead Good Club: the front page, headed \"Reclaim your brain. Stop the Rot\"", width: 1440, height: 900 },
      phone: { src: "/work/deadgoodclub-phone.jpg", alt: "The Dead Good Club: the front page on a phone", width: 780, height: 1688 },
    },
    illustration: "skelington",
  },
  {
    id: "sea-buddies",
    name: "Sea-Buddies",
    tagline: "An aquarium to decorate and play in",
    hook: "A tiny aquarium you are given, then left alone to play with.",
    description:
      "Sea-Buddies is an interactive aquarium that people can decorate and play in. It is the free gift the Dead Good Club gives every new member, advertised the way mail-order novelties once were: just add water.",
    year: "2025",
    role: "Design and build",
    stack: ["Next.js", "React", "TypeScript"],
    problem:
      "The gift for joining a newsletter is usually a PDF nobody opens. The Dead Good Club is about attention, so its gift had to be worth some: something to do, not something to read.",
    approach:
      "I designed the world, the interactions and the build as one small place: a tank to decorate, and the creatures that live in it to keep company.",
    decisions: [
      "A toy, not a tutorial: there is nothing to finish and nothing to win.",
      "Sold like a novelty: the coupon and the promise to just add water set the tone before the tank opens.",
      "A gift for members: it arrives after joining, as a thank-you.",
    ],
    proof: { figure: "1", caption: "tank, yours to decorate, free to every new member of the Dead Good Club" },
    outcomes: ["It was designed as a tiny world to enter, rather than a page to read."],
    fieldNotes: [
      "World design: what lives in the tank, and how it behaves.",
      "Interaction design: decorating and play.",
      "Build: one small place, made to be returned to.",
    ],
    next: "More to put in the tank.",
    shotCaption: "the aquarium",
    illustration: "alien",
  },
  {
    id: "how-to-puzzle-out-ai-writing",
    name: "How to Puzzle Out AI Writing",
    tagline: "Three crosswords about the tells",
    hook: "Learn to spot machine-written prose by solving it, one clue at a time.",
    description:
      "How to Puzzle Out AI Writing is a set of three interactive crosswords that teach people to recognise common signs of AI-generated writing. It is the Dead Good Club's second bonus, free to members.",
    year: "2025",
    role: "Design and build",
    stack: ["Next.js", "React", "TypeScript"],
    problem:
      "Lists of the signs of AI writing are easy to skim and easy to turn into accusations. People remember what they work out for themselves, and a puzzle is a kinder teacher than a checklist.",
    approach: "I wrote and built three interactive crosswords, each on one kind of tell: the words, the shapes, and the chat-back.",
    decisions: [
      "Three small puzzles, not one big one: each kind of tell gets a grid of its own.",
      "A puzzle, not a detector: it teaches noticing, and never claims to prove who wrote something.",
      "Free to members: it is a gift, not a course.",
    ],
    proof: { figure: "3", caption: "crosswords: the words, the shapes and the chat-back" },
    outcomes: ["The aim is to build media literacy without turning the experience into a gotcha."],
    fieldNotes: [
      "The words: vocabulary that turns up too often.",
      "The shapes: the patterns sentences and paragraphs fall into.",
      "The chat-back: the phrases of a chatbot answering.",
    ],
    next: "New clues as the tells change.",
    shotCaption: "a crossword in play",
    illustration: "cat",
  },
  {
    id: "mobilefreemondays",
    name: "Mobile Free Mondays",
    tagline: "One day a week without your phone",
    hook: "A weekly invitation to give your phone the whole day off.",
    description: "Mobile Free Mondays is a Dead Good Club campaign that invites people to make Monday a phone-free day. It is free to join, with a pledge, a screen-time calculator, printable posters and guides for homes, schools, workplaces and venues.",
    year: "2026",
    role: "Campaign Design + Development",
    stack: [
      "Next.js",
      "TypeScript",
      "Notion",
    ],
    problem: "On average we spend 4.5 hours a day on our phones, and 41% of people in the UK say they have little or no control over how they use them. Detoxes and challenges ask for too much and rarely last past the first week.",
    approach: "Framed it as an invitation, not a detox: one day, every week, no proof required. Built the pledge, a screen-time calculator, a public wall of names and free printable guides for four settings.",
    decisions: [
      "Monday on purpose: the \"fresh start effect\" (Dai, Milkman and Riis, 2014) shows a new week makes a new habit easier to begin.",
      "A pledge with no strings: not a petition, no donation, and nobody checks your screen time.",
      "Plan for the people around you: the guide starts with telling others and keeping urgent contact working.",
    ],
    proof: { figure: "234", caption: "hours a year taken back per person, from one phone-free day a week" },
    outcomes: [
      "A live campaign site with a pledge, a calculator, a public wall of names and free posters.",
      "Practical guides for home, schools, workplaces, and cafés, pubs and clubs.",
      "The arithmetic made visible: 234 hours a year each, and a modelled 72,000 tonnes of CO₂e a year if one in ten UK smartphone owners took part.",
    ],
    fieldNotes: [
      "It's not a detox, it's not a challenge, just an invitation to reclaim one Monday each week.",
      "'Someday' leaves rather a lot of room in the diary. Monday does not.",
      "A worried partner makes you use your phone more, not less, so the first step is letting people know.",
    ],
    next: "Ready-made packs for schools and workplaces, and a public count of Mondays pledged.",
    shotCaption: "the home page",
    site: { url: "https://www.mobilefreemondays.com/", label: "mobilefreemondays.com" },
    shots: {
      desktop: { src: "/work/mobilefreemondays-desktop.jpg", alt: "Mobile Free Mondays: the home page, headed \"One day a week without your phone\"", width: 1440, height: 900 },
      phone: { src: "/work/mobilefreemondays-phone.jpg", alt: "Mobile Free Mondays: the home page on a phone", width: 780, height: 1688 },
    },
    illustration: "pumpkin",
  },
  {
    id: "repothem",
    name: "REPO THEM",
    tagline: "A Notion-powered CMS",
    hook: "A website you write in Notion, with no admin to log in to and no build to run.",
    description: "REPO THEM is a free, open-source Next.js template that uses a single Notion database as its CMS. It is made to be forked: duplicate the Notion template, connect it, deploy, and every word on the site is a row you can edit.",
    year: "2026",
    role: "Design + Development, open source",
    stack: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Notion API",
      "Vercel",
    ],
    problem: "Small sites end up with a CMS nobody wants to log in to, or with words locked in code that only a developer can change. Building a site with AI is quick, but the copy is then stuck where the people who write it cannot reach it.",
    approach: "Made Notion the CMS. One database holds copy, pages, blog posts, plans, products and questions, and the site reads it. Packaged as a GitHub template that sets up in three steps with no code.",
    decisions: [
      "Read-only by design: the site never writes to Notion, so its integration needs 'Read content' and nothing more.",
      "Plain on purpose, \"like a tin with a label that says what's in it\", so a fork starts from clarity, with four looks to choose from.",
      "Accessibility and search built in from the start: WCAG 2.2 AA, metadata, a sitemap and /llms.txt.",
    ],
    proof: { figure: "10", caption: "minutes from fork to a live site, with nothing to install" },
    outcomes: [
      "An MIT-licensed template with a live demo, free to copy or fork.",
      "Scheduled posts, RSS, a changelog, a pricing page, a Shopify or Printify shop window, and mailing lists through 11 email platforms.",
      "This site runs on it: every word on denot.app is a row in Notion.",
    ],
    fieldNotes: [
      "Change a row and the site follows within a minute. There is no deploy.",
      "An unticked row falls back to the words in the code, so a site can never go blank.",
      "An AI feedback loop turns what visitors report into draft pull requests.",
    ],
    next: "More looks, and more shop and email platforms.",
    shotCaption: "the live demo",
    site: { url: "https://github.com/maewills/repo-them-cms", label: "the repo on GitHub" },
    shots: {
      desktop: { src: "/work/repothem-desktop.jpg", alt: "REPO THEM: the live demo, headed \"a notion-powered cms\"", width: 1440, height: 900 },
      phone: { src: "/work/repothem-phone.jpg", alt: "REPO THEM: the live demo on a phone", width: 780, height: 1688 },
    },
    illustration: "ghost",
  },
  {
    id: "wagscouts",
    hidden: true,
    name: "WagScouts",
    tagline: "Dog development club",
    hook: "Dog care, rebuilt as a club you and your dog belong to.",
    description:
      "Dog development club concept & app. A new-category membership club combining flexible care, structured progression, and recurring community rituals.",
    year: "2026",
    role: "Product + Design",
    stack: ["React", "TypeScript", "Node.js", "PostgreSQL"],
    problem:
      "Traditional dog care locks you into expensive monthly plans with rigid schedules—and leaves both you and your dog missing out on real connection. Dog owners want flexibility, community, and enrichment. Dogs and owners need socialization, structure, and play.",
    approach:
      "Defined the badge progression system, the membership model, and the MVP scope that proves the engagement loop.",
    decisions: [
      "Badges over bookings: progress is what brings people back, not a calendar slot.",
      "Pay per visit, belong all year: no monthly lock-in.",
      "Prove the loop first: the MVP is check-in, badge, ritual and nothing else.",
    ],
    proof: { figure: "12", caption: "badges mapped across three ranks, from Pup to Pathfinder" },
    outcomes: [
      "A product concept designed to turn 'dog care' into identity, belonging, and repeat attendance.",
    ],
    fieldNotes: [
      "Badge progression system creates clear goals and achievements for dogs.",
      "Membership model provides flexibility while ensuring recurring revenue.",
      "Community rituals build strong connections between owners and dogs.",
    ],
    next: "A pilot with one pack of twenty dogs.",
    shotCaption: "the badge book",
    illustration: "doggo",
  },
  {
    id: "jungrdryas",
    hidden: true,
    name: "Jungr.Dryas",
    tagline: "Art showcase and printshop",
    hook: "A print shop told through the eyes of a fictional character.",
    description:
      "The site makes getting to know the artist immediate, turning a simple storefront into an immersive narrative space where each print feels like a portal into the character's universe. The site centers on a fictional character whose perspective and world shape the visual tone, product curation, and browsing experience.",
    year: "2023",
    role: "Solo Developer",
    stack: ["SwiftUI", "Swift", "HealthKit", "iCloud"],
    problem:
      "The site makes getting to know the artist immediate, turning a simple storefront into an immersive narrative space where each print feels like a portal into the character's universe. The site centers on a fictional character whose perspective and world shape the visual tone, product curation, and browsing experience.",
    approach:
      "Designed structure, product detail flow, checkout path, and a calm, gallery-like browsing experience.",
    decisions: [
      "The character narrates the shop: every label is in their voice.",
      "Gallery pace: one print per screen.",
      "A short checkout: three taps and it is yours.",
    ],
    proof: { figure: "3", caption: "taps from a print to the checkout" },
    outcomes: [
      "A simple storefront that makes buying feel easy and intentional.",
    ],
    fieldNotes: [
      "Adding friction to habit creation (remove one to add one) reduced churn by 22%.",
      "HealthKit integration turned passive health data into a gentle daily mirror.",
      "The most requested feature — a streak counter — is the one we will never build.",
    ],
    next: "Limited print drops, each released with a new chapter of the story.",
    shotCaption: "the print gallery",
    illustration: "alien",
  },
];

/** The projects on the site: the book's pages, the case studies, the Work
 *  page. A project marked `hidden` is kept above but appears nowhere. */
export const projects: Project[] = everyProject.filter((project) => !project.hidden);

export function findProject(id: string): Project | undefined {
  return projects.find((project) => project.id === id);
}

/** Where a project's case study lives. */
export function workUrl(project: Pick<Project, "id">): string {
  return `/work/${project.id}`;
}
