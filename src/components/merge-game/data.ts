// Merge Mae — a playable CV.
// Each merge chain maps to a strand of Megan Williams' CV, and every tier
// discovered reveals a real entry told as a STAR story (Situation, Task,
// Action, Result). Sources: the Read.cv linked in the footer and the
// "Employed" folder archive.

export type ChainId = "career" | "firstact" | "craft" | "toolkit" | "lore";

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
    id: "career",
    title: "The Career Saga",
    color: "#c4520a",
    tiers: [
      {
        name: "Mystic Egg",
        glyph: "🥚",
        flavor: "Every saga hatches from somewhere. Merge three to begin.",
      },
      {
        name: "Hatchling",
        glyph: "🐣",
        flavor: "First flight, first fires.",
        heading: "Marketing & Events Director",
        sub: "sjDANCEco · San Jose, California · 2006 – 2010",
        star: {
          situation:
            "A non-profit dance company with an annual cultural festival, thin funding, and no real digital presence.",
          task: "Grow participation and sponsorship, and drag the marketing into the digital age.",
          action:
            "Managed the festival end to end — from grants to logistics — secured sponsors, launched the website, blog, and social channels, and built a data-driven email and registration system.",
          result:
            "$30K in sponsorship secured and event participation up 15% year over year.",
        },
      },
      {
        name: "Dragonet",
        glyph: "🐲",
        flavor: "Small dragon, serious wingspan.",
        heading: "CRM & Email Marketing Manager",
        sub: "Children's Musical Theater · San Jose, California · 2007 – 2011",
        star: {
          situation:
            "A beloved theatre running on donations, with a clunky giving flow and a huge but under-used mailing list.",
          task: "Modernise how the organisation engaged donors and audiences.",
          action:
            "Led an enterprise-level CRM implementation and website redesign, optimised the payment process, and used analytics to segment and personalise a 50,000+ subscriber newsletter programme.",
          result:
            "Donations up 24%, with open and click rates above industry standard.",
        },
      },
      {
        name: "Sky Dragon",
        glyph: "🐉",
        flavor: "Ten years riding the thermals of digital product.",
        heading: "Product Manager",
        sub: "Digital Strategy Consulting · London · 2011 – 2021",
        star: {
          situation:
            "Enterprise clients — Mastercard, Unilever, Coca-Cola — needing complex e-learning that worked identically for tens of thousands of people worldwide.",
          task: "Deliver consistent, accessible digital products across devices, platforms, and cultures.",
          action:
            "Designed intuitive e-learning interfaces, established design systems and WCAG-compliant component libraries, and led research and usability testing with cross-functional teams.",
          result:
            "40,000+ users across 30+ countries, completion rates consistently at 85%+, and 95% user satisfaction.",
        },
      },
      {
        name: "Elder Dragon",
        glyph: "👑",
        flavor: "The apex of the saga — so far.",
        heading: "Learning Experience Designer & Strategy Lead",
        sub: "Quadmark · London · 2021 – 2026",
        star: {
          situation:
            "Google's retail training platform and curriculums needed a rethink, and clients like Waymo, Chromebook, and Made by Google wanted large-scale training platforms built from scratch.",
          task: "Lead design from discovery to delivery, and prove the impact in numbers.",
          action:
            "Ran a user-centred, data-driven redesign; shaped product vision including onboarding, a rewards programme, and global content strategy; advised on AI enablement, CRM and API architecture.",
          result:
            "A 70+ NPS score on the redesigned platform — and measurable business impact across every client programme.",
        },
      },
    ],
  },
  {
    id: "firstact",
    title: "The First Act",
    color: "#3d1d5c",
    tiers: [
      {
        name: "Ballet Slipper",
        glyph: "🩰",
        flavor: "Before the pixels, there was the stage. Merge three slippers.",
      },
      {
        name: "Corps Dancer",
        glyph: "💃",
        flavor: "Professional. On pointe.",
        heading: "Professional Dancer",
        sub: "California",
        star: {
          situation:
            "Fresh out of one of the top performing arts programmes in the US, in a field where almost nobody makes it professionally.",
          task: "Earn a place on professional stages.",
          action:
            "Trained relentlessly in performance, choreography, anatomy, and somatic technique — and auditioned, and auditioned.",
          result:
            "Danced professionally for Peninsula Ballet Theatre, Firebird Dance Theatre, Presidio Dance Theatre, and Young Artists Ballet Theatre.",
        },
      },
      {
        name: "Dance Teacher",
        glyph: "🎭",
        flavor: "Passing the craft along.",
        heading: "Dance Instructor",
        sub: "Bay Area studios · 2004 – 2010",
        star: {
          situation:
            "Studios across the Bay Area with students from age four to adult, each needing a different way in.",
          task: "Teach ballet, jazz, hip hop, and modern so every learner actually progressed.",
          action:
            "Designed classes around each group's level and motivation — the first lessons in designing learning experiences, just with bodies instead of screens.",
          result:
            "Six years teaching across six studios, from Dance Connection to Western Ballet.",
        },
      },
      {
        name: "Movement Master",
        glyph: "🔥",
        flavor: "Whole-body conditioning, whole-career range.",
        heading: "Certified Personal Trainer",
        sub: "Focus Fitness UK · 2018",
        star: {
          situation:
            "A decade into digital work, the movement expertise was still there — unused.",
          task: "Turn a dancer's knowledge of the body into a formal coaching qualification.",
          action:
            "Completed Level 3 Personal Trainer and Level 2 Gym Instructor certifications, building programmes around posture, alignment, and whole-body conditioning.",
          result:
            "Proof the range runs from barre to product board.",
        },
      },
    ],
  },
  {
    id: "craft",
    title: "The Design Craft",
    color: "#7a4aaf",
    tiers: [
      {
        name: "Spark",
        glyph: "✨",
        flavor: "A stray idea, not yet a shape. Merge three sparks.",
      },
      {
        name: "Sketch",
        glyph: "✏️",
        flavor: "Where the thinking gets drawn.",
        heading: "User-Centred Design",
        sub: "Prototyping & learning experience design",
        star: {
          situation:
            "A certification programme whose one-size-fits-all assessments were losing learners partway through.",
          task: "Reimagine the learning experience around the individual learner.",
          action:
            "Iterated mobile-first prototypes and user flows in Claude and Figma, ran usability testing, refined the information architecture, and introduced personalised assessments.",
          result: "Completion rates boosted by 17%.",
        },
      },
      {
        name: "Blueprint",
        glyph: "📐",
        flavor: "Measured twice, tested more.",
        heading: "Research & Journey Mapping",
        sub: "Decisions with evidence behind them",
        star: {
          situation:
            "An ambassador programme that people joined but drifted away from, with advocacy content going unread.",
          task: "Understand who the users really were and design engagement they'd come back for.",
          action:
            "Conducted comprehensive user research, built personas and journey maps, and designed seamless engagement flows from them.",
          result:
            "Ambassador membership up 35% and a 40% increase in completion of advocacy content.",
        },
      },
      {
        name: "Enchanted Prototype",
        glyph: "🔮",
        flavor: "The craft, fully charged.",
        heading: "Strategy, Metrics & Inclusion",
        sub: "Design that scales and welcomes everyone",
        star: {
          situation:
            "A platform where users showed up once and quietly never returned.",
          task: "Optimise the entire journey — awareness, onboarding, retention.",
          action:
            "Instrumented every touchpoint with UX metrics and data visualisation, layered in gamification and personalisation, and held it all to inclusive, WCAG-accessible standards.",
          result: "Weekly-to-monthly active user ratio more than doubled, from 8% to 17%.",
        },
      },
    ],
  },
  {
    id: "toolkit",
    title: "The Toolkit",
    color: "#4a5420",
    tiers: [
      {
        name: "Cog",
        glyph: "🔩",
        flavor: "One small part of a bigger machine. Merge three cogs.",
      },
      {
        name: "Toolbox",
        glyph: "🧰",
        flavor: "The design bench.",
        heading: "Design & Planning Tools",
        sub: "Where the work takes shape",
        bullets: [
          "Figma, Affinity, and Recraft for design and visual craft.",
          "Claude, Perplexity, and Higgsfield for AI-first content production and QA.",
          "Notion and Google Workspace for planning and remote collaboration.",
        ],
      },
      {
        name: "Arcane Engine",
        glyph: "⚙️",
        flavor: "It builds. It ships. It hums.",
        heading: "Development & Platforms",
        sub: "From prototype to production",
        bullets: [
          "Claude Code, Windsurf/Devin, and Antigravity for AI-assisted building.",
          "HTML, CSS, Supabase, and GitHub — with deploys on Vercel and AWS.",
          "Learning and content management systems, including Wordpress.",
        ],
      },
      {
        name: "Observatory",
        glyph: "🔭",
        flavor: "Watching what users actually do.",
        heading: "Analytics & Insight",
        sub: "Measure, learn, repeat",
        bullets: [
          "GA4, PostHog, Pendo, and Hotjar for behavioural analytics.",
          "User testing programmes that close the feedback loop.",
          "UX metrics and data visualisation driving product decisions.",
        ],
      },
    ],
  },
  {
    id: "lore",
    title: "The Lore",
    color: "#8b1515",
    tiers: [
      {
        name: "Scroll",
        glyph: "📜",
        flavor: "Knowledge, rolled tight. Merge three scrolls.",
      },
      {
        name: "Tome",
        glyph: "📖",
        flavor: "The first volume.",
        heading: "Bachelor of Fine Arts, Dance",
        sub: "Cornish College of the Arts · Seattle, Washington · 2001 – 2004",
        bullets: [
          "One of the top visual and performing arts colleges in the US.",
          "Equal emphasis on physical mastery and creative expression — performance, choreography, and teaching.",
          "Where the deep passions for film, TV, and music took root.",
        ],
      },
      {
        name: "Grimoire",
        glyph: "📚",
        flavor: "Heavier reading, stronger magic.",
        heading: "Postgraduate Study",
        sub: "London",
        bullets: [
          "MSc Digital Marketing · London School of Business and Finance · 2012.",
          "Designing for the Internet · UAL Central Saint Martins, professional development.",
        ],
      },
      {
        name: "Laurel",
        glyph: "🎓",
        flavor: "Sealed, certified, framed.",
        heading: "Certifications",
        sub: "The official stamps",
        bullets: [
          "Certified SAFe® 5 Product Owner / Product Manager.",
          "AI for Product Management.",
          "Product Analytics Certification.",
          "Google Project Management Certification.",
          "Optimizely Experiment Collaboration.",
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
  quote:
    "“Answers are easy. It's asking the right questions which is hard.” — Doctor Who, The Face of Evil (1977)",
  summary:
    "A Learning Experience & Product Designer who has spent 10+ years making digital learning fun and friendly — turning complicated tech into something that feels as natural as your favourite app.",
  links: {
    linkedin: "https://www.linkedin.com/in/maewills/",
    cv: "https://glossy-time-21a.notion.site/Megan-Williams-2506f6ccb2c1800e9ce7dc774f87a33b",
    portfolio: "/",
  },
};

export const chainById = (id: ChainId): ChainDef =>
  CHAINS.find((c) => c.id === id)!;

// Total number of discoverable CV entries (every tier above the base item).
export const TOTAL_DISCOVERIES = CHAINS.reduce(
  (n, c) => n + c.tiers.length - 1,
  0
);
