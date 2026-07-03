// Merge Mae — a playable CV.
// Three merge chains, each built from concrete work examples (not job
// titles). Every merge reveals a STAR story; the three chain Masters
// combine in one legendary merge: Marketing Operations Specialist,
// Canva World Tour.

export type ChainId = "events" | "email" | "precision" | "legend";

export interface StarStory {
  situation: string;
  task: string;
  action: string;
  result: string;
}

export interface TierDef {
  name: string;
  glyph: string;
  flavor: string;
  heading?: string;
  sub?: string;
  star?: StarStory;
  bullets?: string[];
}

export interface ChainDef {
  id: ChainId;
  title: string;
  color: string;
  tiers: TierDef[];
}

export const CHAINS: ChainDef[] = [
  {
    id: "events",
    title: "The Events Chain",
    color: "#c4520a",
    tiers: [
      {
        name: "Ticket Stub",
        glyph: "🎟️",
        flavor: "Admit one. Merge three to raise the curtain.",
      },
      {
        name: "Festival Founder",
        glyph: "💃",
        flavor: "Ten thousand people showed up.",
        heading: "Annual Dance Festival — sjDANCEco",
        sub: "San Jose · 2006 – 2010",
        star: {
          situation:
            "A non-profit dance company with an annual festival to fill and thin funding to do it with.",
          task: "Own the festival end to end and make it grow, year after year.",
          action:
            "Ran ticketing, registration, email campaigns, grants, digital promotion, and end-to-end logistics.",
          result:
            "10,000+ viewers, 60+ dance groups, $30K+ in annual sponsorship, and 15% year-over-year growth.",
        },
      },
      {
        name: "Horde Marshal",
        glyph: "🧟",
        flavor: "Undead. Extremely well organised.",
        heading: "World Zombie Day London",
        sub: "London · 2011 – 2019",
        star: {
          situation:
            "An annual charity walk in a 50+ city global network, run on goodwill and shoestrings.",
          task: "Keep it shambling — and growing — for nearly a decade.",
          action:
            "Owned ticketing, email marketing, and WhatsApp for Business comms across the full arc: campaign planning, day-of operations, post-event follow-up.",
          result:
            "Coverage by BBC World News, The Guardian, BuzzFeed, Time Out, and Huffington Post.",
        },
      },
      {
        name: "Global Producer",
        glyph: "🌐",
        flavor: "Thirty countries, one calendar.",
        heading: "Enterprise Training Events & Webinars — DSC",
        sub: "London · 2011 – 2021",
        star: {
          situation:
            "Enterprise clients — Mastercard, Unilever, Coca-Cola, PwC — needing training events that worked identically everywhere.",
          task: "Deliver webinars, instructor-led sessions, and eLearning at global enterprise scale.",
          action:
            "Produced blended training programmes end to end, from webinar delivery to instructor-led events to eLearning.",
          result:
            "40,000+ users across 30+ countries, 85%+ completion, 95% satisfaction.",
        },
      },
      {
        name: "Event Ops Master",
        glyph: "🏟️",
        flavor: "The chain complete: operations at Google scale.",
        heading: "Google Retail Training — Full Platform Redesign",
        sub: "Quadmark for Google · 2021 – 2026",
        star: {
          situation:
            "Google's retail training platform, certification, and advocacy programmes needed a full rethink.",
          task: "Redesign the platform and prove the impact in numbers.",
          action:
            "Led the full platform redesign and rebuilt the certification and ambassador programmes around the people using them.",
          result:
            "22% engagement lift — adopted across additional global markets and languages — 70 NPS, ambassador membership +35%, content completion +40%.",
        },
      },
    ],
  },
  {
    id: "email",
    title: "The Email Chain",
    color: "#7a4aaf",
    tiers: [
      {
        name: "Sealed Letter",
        glyph: "✉️",
        flavor: "Unopened potential. Merge three to hit send.",
      },
      {
        name: "List Builder",
        glyph: "📮",
        flavor: "Fifty thousand inboxes, earned.",
        heading: "CMT Newsletter Programme",
        sub: "Children's Musical Theater · 2007 – 2011",
        star: {
          situation:
            "A 50,000+ subscriber list on Constant Contact, powering a theatre that ran on donations.",
          task: "Lift engagement and turn the list into revenue.",
          action:
            "Ran A/B testing, led a CRM migration and redesign, and integrated Eventbrite and Tessitura.",
          result:
            "Migration lifted opens and click-throughs 15%; the CRM redesign drove donations up 24% — with rates above industry standard throughout.",
        },
      },
      {
        name: "Automation Weaver",
        glyph: "🔗",
        flavor: "The emails send themselves now.",
        heading: "Outbound Comms & Lead Gen — DSC",
        sub: "London · 2011 – 2021",
        star: {
          situation:
            "A company blog, subscriber newsletter, and website all fed by manual, error-prone data shuffling.",
          task: "Own outbound comms and automate the pipeline behind them.",
          action:
            "Ran the stack on Mailchimp and HubSpot, and built API integrations between the LMS, CRM, and Mailchimp to automate data imports and lead-gen workflows.",
          result:
            "A decade of outbound comms delivered on rails instead of by hand.",
        },
      },
      {
        name: "Signal Architect",
        glyph: "📲",
        flavor: "From zero to notification.",
        heading: "Email + Push System from Zero — Chromebook",
        sub: "OneSignal · Quadmark for Google · 2021 – 2026",
        star: {
          situation:
            "Chromebook's programme had no email or push notification system at all.",
          task: "Build the entire comms system from zero.",
          action:
            "Created the style guide, email templates, testing protocols, and approval workflows; segmented audiences (Chromebook Crew RSAs vs Ambassadors); architected the points and rewards system.",
          result:
            "A complete email and push infrastructure, built from nothing and running in production.",
        },
      },
      {
        name: "Email Lifecycle Architect",
        glyph: "📡",
        flavor: "The chain complete: the full lifecycle, automated.",
        heading: "5-Phase Lifecycle Comms — Waymo",
        sub: "Exceed & Cornerstone LMS · Quadmark for Google · 2021 – 2026",
        star: {
          situation:
            "Waymo's LMS comms across Exceed and Cornerstone had no coherent strategy — learners enrolled and drifted.",
          task: "Design the complete communications lifecycle.",
          action:
            "Built a 5-phase sequence — Awareness → Onboarding → Habits → Completion → Repeat — with trigger-based automation on enrolment, due dates, and milestones; HTML templates, dynamic variable personalisation, and UTM tracking.",
          result: "Weekly-to-monthly active users more than doubled: 8% → 17%.",
        },
      },
    ],
  },
  {
    id: "precision",
    title: "The Precision Chain",
    color: "#4a5420",
    tiers: [
      {
        name: "Jeweler's Loupe",
        glyph: "🔍",
        flavor: "Look closer. Merge three to see clearly.",
      },
      {
        name: "Taxonomy Keeper",
        glyph: "🏷️",
        flavor: "A place for everything.",
        heading: "Naming Conventions & Taxonomy",
        sub: "Quadmark for Google · 2021 – 2026",
        star: {
          situation:
            "Cross-functional stakeholders at Google touching shared systems — each with their own idea of what to call things.",
          task: "Make production self-serve without letting data hygiene or compliance break.",
          action:
            "Built repeatable production standards: naming conventions, module structures, templates, and approval flows.",
          result:
            "Stakeholders self-serve safely — no broken data hygiene, no compliance slips. A named core competency on the MarTech CV.",
        },
      },
      {
        name: "GDPR Native",
        glyph: "🛡️",
        flavor: "Consent built in, not bolted on.",
        heading: "Multi-Region Compliance — Mastercard Gold Standard",
        sub: "DSC · 40,000+ users · 30+ countries",
        star: {
          situation:
            "A flagship enterprise programme spanning 30+ countries, each with its own privacy expectations.",
          task: "Deliver at scale with zero compliance failures.",
          action:
            "Designed consent capture in from the start — cookie and preference handling as architecture, not retrofit.",
          result: "100% compliance delivery across 40,000+ users.",
        },
      },
      {
        name: "QA Sentinel",
        glyph: "✅",
        flavor: "Nothing ships broken.",
        heading: "Systematic QA & Testing Cycles",
        sub: "Made by Google & enterprise programmes",
        star: {
          situation:
            "Launches and sends kept surfacing last-minute issues right before go-live.",
          task: "Make reliability systematic instead of heroic.",
          action:
            "Instituted structured QA cycles — template QA, link validation, segmentation checks — plus a UTM and link-tracking framework for Made by Google and WCAG-aware accessibility checks.",
          result:
            "Measurably improved reliability and far fewer pre-launch fire drills.",
        },
      },
      {
        name: "Zero-Error Production Engine",
        glyph: "⚙️",
        flavor: "The chain complete: three programmes, zero degradation.",
        heading: "AI-Integrated Production Workflow",
        sub: "Quadmark for Google · 2021 – 2026",
        star: {
          situation:
            "Three enterprise Google programmes running simultaneously — a load that normally breaks quality or people.",
          task: "Keep all three at full quality without scaling headcount.",
          action:
            "Built an AI-integrated production workflow: prompt frameworks with pedagogical and brand guardrails, Perplexity and Claude for learner research, and AI video to replace the SME filming bottleneck.",
          result:
            "All three programmes delivered simultaneously with zero quality degradation.",
        },
      },
    ],
  },
  {
    id: "legend",
    title: "The Legendary Merge",
    color: "#9a6b08",
    tiers: [
      {
        // Never spawned or merged into normally — the legendary is created
        // by combining the three chain Masters.
        name: "Spark of Destiny",
        glyph: "✨",
        flavor: "Bring the three Masters together on the board.",
      },
      {
        name: "Marketing Operations Specialist",
        glyph: "🌟",
        flavor: "Three Masters. One legendary merge.",
        heading: "Canva World Tour",
        sub: "London · 6 months · the role this whole board was building toward",
        bullets: [
          "WAU/MAU 8% → 17% · +22% engagement · 100% compliance.",
          "50K+ subscribers · 10K+ event attendees · 40K users across 30 countries.",
          "3 systems built from zero.",
          "EMEA timezone slot currently empty.",
          "Hard-to-convert Canva user = conversion empathy from the inside.",
        ],
      },
    ],
  },
];

export const PROFILE = {
  name: "Megan Williams",
  aka: "Mae Wills",
  title: "Strategic Learning and Experience Designer",
  location: "London",
  seeking: "Marketing Operations Specialist — Canva World Tour · London",
  quote:
    "“Answers are easy. It's asking the right questions which is hard.” — Doctor Who, The Face of Evil (1977)",
  summary:
    "Events, email, and zero-error production ops — proven at Google scale, from festivals of 10,000 to lifecycle systems built from zero.",
  links: {
    linkedin: "https://www.linkedin.com/in/maewills/",
    cv: "https://glossy-time-21a.notion.site/Megan-Williams-2506f6ccb2c1800e9ce7dc774f87a33b",
    portfolio: "/",
  },
};

export const chainById = (id: ChainId): ChainDef =>
  CHAINS.find((c) => c.id === id)!;

// Chains whose relics spawn and merge normally (the legendary is special).
export const PLAYABLE_CHAINS = CHAINS.filter((c) => c.id !== "legend");

export const LEGEND_KEY = "legend:1";

// Total number of discoverable CV entries (every tier above the base item).
export const TOTAL_DISCOVERIES = CHAINS.reduce(
  (n, c) => n + c.tiers.length - 1,
  0
);
