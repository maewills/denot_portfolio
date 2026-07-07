// Merge Me:gan — a playable CV.
// Built from the Merge Me:gan PRD and content matrix: five merge chains
// (each a dragon family), six map regions that heal as discoveries are
// made, and unlock cards drawn verbatim from the content matrix.

export type ChainId = "systems" | "leadership" | "culture" | "arts" | "founder";

export type CardType = "Capability" | "Milestone" | "Proof" | "Identity";

export interface TierDef {
  name: string;
  glyph: string;
  flavor: string;
  cardType?: CardType;
  object?: string; // the matrix "player object" tile name
  region?: string; // region label shown on the card
  heading?: string;
  unlock?: string; // matrix unlock text, verbatim
  bullets?: string[];
}

export interface ChainDef {
  id: ChainId;
  title: string;
  family: string; // dragon family name
  color: string;
  tiers: TierDef[];
}

export interface RegionDef {
  name: string;
  glyph: string;
  intro: string;
  threshold: number; // discoveries required to heal this region
}

// Regions heal bottom-up on the board, one row each.
export const REGIONS: RegionDef[] = [
  {
    name: "Foundations",
    glyph: "🕯️",
    threshold: 0,
    intro:
      "Learning design, ed-tech, and operational depth — over a decade of ground that everything else grew from.",
  },
  {
    name: "Platform Strategy",
    glyph: "🧭",
    threshold: 2,
    intro:
      "Product strategy inside constrained platforms: making third-party systems work harder than their vendor roadmaps.",
  },
  {
    name: "Culture & Events",
    glyph: "🎃",
    threshold: 4,
    intro:
      "Public rituals, undead hordes, and dance floors — participation as a designed experience.",
  },
  {
    name: "Arts & World-Building",
    glyph: "🌙",
    threshold: 8,
    intro:
      "Symbolism, voice, and atmosphere as working materials, not decoration.",
  },
  {
    name: "Founder Chapter",
    glyph: "⚓",
    threshold: 12,
    intro:
      "Denot LTD and Starboard Manifest: independent execution from idea to launch.",
  },
  {
    name: "Future Zone",
    glyph: "🗺️",
    threshold: 16,
    intro: "Not “looking for work” — what Megan builds next.",
  },
];

export const CHAINS: ChainDef[] = [
  {
    id: "systems",
    title: "Systems & Product",
    family: "Lantern Dragons",
    color: "#4a5420",
    tiers: [
      {
        name: "Lantern Egg",
        glyph: "🥚",
        flavor: "A soft glow inside the shell. Merge three to hatch.",
      },
      {
        name: "Lantern Hatchling",
        glyph: "🐣",
        flavor: "Lit from within, learning fast.",
        cardType: "Capability",
        object: "Lesson Plan",
        region: "Foundations",
        heading: "Early Learning Design & LMS Craft",
        unlock:
          "Learned to design experiences for understanding, not just delivery.",
        bullets: [
          "Ran complex learning systems in practice, not only in theory.",
          "Built depth in education technology as a long-term systems domain.",
        ],
      },
      {
        name: "Lantern Whelp",
        glyph: "🐲",
        flavor: "Small dragon, structural thinking.",
        cardType: "Proof",
        object: "Constraint Diagram",
        region: "Platform Strategy",
        heading: "Vendor-Constrained Platform Product Work",
        unlock: "Made constrained platforms feel bigger than their roadmaps.",
        bullets: [
          "Designed the path around the product, not just the product itself.",
          "Guided people into value instead of leaving them to guess.",
        ],
      },
      {
        name: "Lantern Dragon",
        glyph: "🐉",
        flavor: "Every channel, one glow.",
        cardType: "Proof",
        object: "Signal Network",
        region: "Platform Strategy",
        heading: "CRM, Email & Cross-Channel Lifecycle",
        unlock: "Treats messaging as product infrastructure, not decoration.",
        bullets: [
          "Designs email journeys that move people through products with intention.",
          "Designs relationship systems, not just isolated campaigns.",
          "Understands who should hear what, when, and why.",
        ],
      },
      {
        name: "Product Strategist",
        glyph: "🧭",
        flavor: "The Lantern line, fully grown.",
        cardType: "Identity",
        object: "Compass Rose",
        region: "Platform Strategy",
        heading: "Product Strategist",
        unlock: "Product strategist with systems depth, not backlog admin.",
        bullets: [
          "Years of recent focus on product strategy across LMS and enterprise platforms.",
        ],
      },
    ],
  },
  {
    id: "leadership",
    title: "Leadership & Operations",
    family: "Moon Witch Dragons",
    color: "#c4520a",
    tiers: [
      {
        name: "Moon Egg",
        glyph: "🥚",
        flavor: "Best merged under a crescent moon. Three will do.",
      },
      {
        name: "Moon Witch Hatchling",
        glyph: "🐣",
        flavor: "Already keeping a tiny calendar.",
        cardType: "Capability",
        object: "Release Ledger",
        region: "Platform Strategy",
        heading: "Roadmaps & Release Planning",
        unlock: "Turned ambiguity into a plan other people could move through.",
      },
      {
        name: "Moon Witch Whelp",
        glyph: "🐲",
        flavor: "Holds the room without raising its voice.",
        cardType: "Capability",
        object: "Roundtable Token",
        region: "Platform Strategy",
        heading: "Cross-Functional Coordination",
        unlock: "Held alignment across different priorities and constraints.",
        bullets: [
          "Builds communications that carry people from first touch to long-term value.",
        ],
      },
      {
        name: "Moon Witch Dragon",
        glyph: "🐉",
        flavor: "Conducts the whole rehearsal.",
        cardType: "Milestone",
        object: "Rehearsal Book",
        region: "Arts & World-Building",
        heading: "Assistant Director, Modern Dance Company",
        unlock:
          "Helped lead a live creative company, balancing art, people, and execution.",
        bullets: [
          "Held the shape of performance through rehearsal, feedback, and precision.",
          "Leads people in real time, not only through screens and systems.",
        ],
      },
      {
        name: "Cross-Functional Lead",
        glyph: "🔑",
        flavor: "The Moon Witch line, fully grown.",
        cardType: "Identity",
        object: "Cue Sheet",
        region: "Platform Strategy",
        heading: "Cross-Functional Lead",
        unlock: "Leads across functions — rooms, roadmaps, and rehearsals.",
      },
    ],
  },
  {
    id: "culture",
    title: "Culture & Community",
    family: "Pumpkin Dragons",
    color: "#8b1515",
    tiers: [
      {
        name: "Pumpkin Egg",
        glyph: "🥚",
        flavor: "Something mischievous is growing in there.",
      },
      {
        name: "Pumpkin Hatchling",
        glyph: "🐣",
        flavor: "Born dancing.",
        cardType: "Milestone",
        object: "Class Flyer",
        region: "Culture & Events",
        heading: "sjDANCEco — Movement-Led Community Brand",
        unlock:
          "Built participation through movement, rhythm, and repeat attendance.",
      },
      {
        name: "Pumpkin Whelp",
        glyph: "🐲",
        flavor: "Leads the horde. Politely.",
        cardType: "Capability",
        object: "Route Map",
        region: "Culture & Events",
        heading: "World Zombie Day: London — Event Design",
        unlock: "Designed a city-scale ritual people could step into together.",
        bullets: [
          "Organized volunteers and crowds to make chaos feel safe and fun.",
          "Used spectacle in service of causes, not just attention.",
        ],
      },
      {
        name: "Pumpkin Dragon",
        glyph: "🐉",
        flavor: "Knows when the show should end.",
        cardType: "Proof",
        object: "Farewell Banner",
        region: "Culture & Events",
        heading: "World Zombie Day — Legacy & Closing Statement",
        unlock:
          "Ended on purpose and left a path for others instead of letting it decay.",
        bullets: [
          "Kept a subcultural event alive through consistency and care.",
        ],
      },
      {
        name: "Community World-Builder",
        glyph: "💀",
        flavor: "The Pumpkin line, fully grown.",
        cardType: "Identity",
        object: "Club Sigil",
        region: "Future Zone",
        heading: "Dead Good Club",
        unlock:
          "Building the next chapter of culture, community, and real-world connection.",
        bullets: [
          "Helps people meet technology critically, creatively, and together.",
        ],
      },
    ],
  },
  {
    id: "arts",
    title: "Arts & Expression",
    family: "Black Cat Dragons",
    color: "#7a4aaf",
    tiers: [
      {
        name: "Black Cat Egg",
        glyph: "🥚",
        flavor: "It purrs before it hatches.",
      },
      {
        name: "Black Cat Hatchling",
        glyph: "🐣",
        flavor: "Navigates by starlight and taste.",
        cardType: "Capability",
        object: "Sailor's Mark",
        region: "Arts & World-Building",
        heading: "Maritime Symbolism & Mood",
        unlock: "Uses maritime lore as a compass for product and identity.",
        bullets: ["Builds mood and atmosphere, not just interfaces."],
      },
      {
        name: "Black Cat Whelp",
        glyph: "🐲",
        flavor: "Grooms every pixel into place.",
        cardType: "Capability",
        object: "Logo Glyph",
        region: "Arts & World-Building",
        heading: "Visual Branding & Design Systems",
        unlock: "Turns abstract ideas into systems of shape, color, and meaning.",
        bullets: [
          "Makes every send feel like part of the same authored world.",
          "Knows how to make a brand felt physically, socially, and emotionally.",
        ],
      },
      {
        name: "Black Cat Dragon",
        glyph: "🐉",
        flavor: "Keeps a manuscript under one wing.",
        cardType: "Milestone",
        object: "Manuscript Chart",
        region: "Arts & World-Building",
        heading: "Historical Nautical Fiction Project",
        unlock:
          "Bridges research, storytelling, and maritime culture into long-form narrative.",
        bullets: [
          "Writes worlds where product, community, and symbolism become one story.",
        ],
      },
      {
        name: "Authored Aesthetic",
        glyph: "🌙",
        flavor: "The Black Cat line, fully grown.",
        cardType: "Identity",
        object: "Ritual Lantern",
        region: "Founder Chapter",
        heading: "Starboard's Ritual Design Thesis",
        unlock:
          "Designed for the practice of returning, not just the moment of inspiration.",
      },
    ],
  },
  {
    id: "founder",
    title: "Founder & Original Work",
    family: "Sailor Ghost Dragons",
    color: "#3d1d5c",
    tiers: [
      {
        name: "Sailor Egg",
        glyph: "🥚",
        flavor: "Salt-crusted and waiting for a tide.",
      },
      {
        name: "Sailor Ghost Hatchling",
        glyph: "🐣",
        flavor: "Already filed its own paperwork.",
        cardType: "Milestone",
        object: "Registry Document",
        region: "Founder Chapter",
        heading: "Denot LTD — AppCraft for the Strange",
        unlock:
          "Built a company to hold apps, design work, and future experiments.",
        bullets: [
          "Turns creative output into tangible products under a coherent brand.",
        ],
      },
      {
        name: "Sailor Ghost Whelp",
        glyph: "🐲",
        flavor: "Six months at sea, log kept daily.",
        cardType: "Proof",
        object: "Logbook",
        region: "Founder Chapter",
        heading: "The Six-Month Solo Build",
        unlock:
          "Committed sustained founder energy to make a real product, not a sketch.",
        bullets: [
          "Proved one founder can ship serious systems with AI and discipline.",
          "Treated an indie app like a product worth hardening.",
        ],
      },
      {
        name: "Sailor Ghost Dragon",
        glyph: "🐉",
        flavor: "Sails delivered, capsule sealed.",
        cardType: "Milestone",
        object: "Manifest Capsule",
        region: "Founder Chapter",
        heading: "Starboard Manifest — Launch",
        unlock:
          "Shipped a cross-platform app built around vision, ritual, and daily return.",
      },
      {
        name: "What Megan Builds Next",
        glyph: "🗺️",
        flavor: "The Sailor Ghost line, fully grown.",
        cardType: "Identity",
        object: "Blank Chart",
        region: "Future Zone",
        heading: "Beyond the Job Title",
        unlock:
          "Not limited to a job title; builds futures where tech, culture, and art meet.",
      },
    ],
  },
];

export const PROFILE = {
  name: "Megan Williams",
  title: "Systems, worlds, and communities — sometimes as products, sometimes as events, sometimes as art",
  location: "London",
  quote:
    "“Answers are easy. It's asking the right questions which is hard.” — Doctor Who, The Face of Evil (1977)",
  summary:
    "Megan Williams is a systems-minded product strategist and cross-disciplinary builder: learning platforms at enterprise scale, a decade of public cultural events, an authored creative practice, and founder-led execution through Denot and Starboard Manifest.",
  links: {
    linkedin: "https://www.linkedin.com/in/maewills/",
    starboard: "https://www.starboardmanifest.com",
    cv: "https://glossy-time-21a.notion.site/Megan-Williams-2506f6ccb2c1800e9ce7dc774f87a33b",
    portfolio: "/",
  },
};

export const GAME_TITLE = "Merge Me:gan";

export const chainById = (id: ChainId): ChainDef =>
  CHAINS.find((c) => c.id === id)!;

// Total number of discoverable cards (every tier above the egg).
export const TOTAL_DISCOVERIES = CHAINS.reduce(
  (n, c) => n + c.tiers.length - 1,
  0
);
