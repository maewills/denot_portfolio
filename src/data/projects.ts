import { Project } from "@/types";

export const projects: Project[] = [
  {
    id: "starboard",
    name: "Starboard",
    tagline: "Vision board app",
    description:
      "A vision-board product with image library, vision board montage video, affirmation, and scheduled reminders.",
    year: "2026",
    role: "Design + Development",
    stack: ["React", "TypeScript", "Next.js", "PostgreSQL"],
    problem:
      "Most manifestation apps are missing features or are not transferable between devices. I wanted an app I could customize and use on both desktop and mobile.",
    approach:
      "Defined a security-first PRD and approach (SOC II-ready patterns), plus a testing strategy to prevent 'vibe-coded' production bugs.",
    outcomes: [
      "Defined a security-first PRD and approach (SOC II-ready patterns), plus a testing strategy to prevent 'vibe-coded' production bugs.",
      "A clear, safe path to ship and iterate with confidence.",
    ],
    fieldNotes: [
      "Security-first approach required careful planning from day one.",
      "Testing strategy prevented production issues and maintained code quality.",
      "Cross-platform compatibility was essential for user experience.",
    ],
    illustration: "witch",
  },
  {
    id: "wagscouts",
    name: "WagScouts",
    tagline: "Dog development club",
    description:
      "Dog development club concept & app. A new-category membership club combining flexible care, structured progression, and recurring community rituals.",
    year: "2026",
    role: "Product + Design",
    stack: ["React", "TypeScript", "Node.js", "PostgreSQL"],
    problem:
      "Traditional dog care locks you into expensive monthly plans with rigid schedules—and leaves both you and your dog missing out on real connection. Dog owners want flexibility, community, and enrichment. Dogs and owners need socialization, structure, and play.",
    approach:
      "Defined the badge progression system, the membership model, and the MVP scope that proves the engagement loop.",
    outcomes: [
      "A product concept designed to turn 'dog care' into identity, belonging, and repeat attendance.",
    ],
    fieldNotes: [
      "Badge progression system creates clear goals and achievements for dogs.",
      "Membership model provides flexibility while ensuring recurring revenue.",
      "Community rituals build strong connections between owners and dogs.",
    ],
    illustration: "doggo",
  },
  {
    id: "deadgoodclub",
    name: "Dead Good Club",
    tagline: "Fighting brain rot",
    description:
      "A content curation and read-later app with an editor built for slow, intentional reading.",
    year: "2023",
    role: "Product + Frontend",
    stack: ["Next.js", "TypeScript", "Postgres", "Radix UI"],
    problem:
      "Neurodivergent communities face constant digital overload and 'brain rot,' but lack structured, creative spaces that teach them how to navigate AI and digital tools mindfully, while also building real connection.",
    approach:
      "Introduced a Depth tagging system: Quick, Considered, Long-form. Built a distraction-free reader with zero pagination.",
    outcomes: [
      "A hybrid funding structure combining membership fees, workshop tickets, grant opportunities, and sponsor partnerships, reducing reliance on any single income stream.",
      "Provided more sustainable operational structure including volunteer coordination, content production cadence, and partner engagement strategy to keep the community active and funded long-term.",
    ],
    fieldNotes: [
      "The Depth tagging system came from one user interview sentence: 'I just need to know how long it'll take.'",
      "Removing the 'popular' sort reduced anxiety and increased article saves by 28%.",
      "Postgres full-text search covered 99% of search needs — no Algolia overhead.",
    ],
    illustration: "skelington",
  },
  {
    id: "jungrdryas",
    name: "Jungr.Dryas",
    tagline: "Art showcase and printshop",
    description:
      "The site makes getting to know the artist immediate, turning a simple storefront into an immersive narrative space where each print feels like a portal into the character's universe. The site centers on a fictional character whose perspective and world shape the visual tone, product curation, and browsing experience.",
    year: "2023",
    role: "Solo Developer",
    stack: ["SwiftUI", "Swift", "HealthKit", "iCloud"],
    problem:
      "The site makes getting to know the artist immediate, turning a simple storefront into an immersive narrative space where each print feels like a portal into the character's universe. The site centers on a fictional character whose perspective and world shape the visual tone, product curation, and browsing experience.",
    approach:
      "Designed structure, product detail flow, checkout path, and a calm, gallery-like browsing experience.",
    outcomes: [
      "A simple storefront that makes buying feel easy and intentional.",
    ],
    fieldNotes: [
      "Adding friction to habit creation (remove one to add one) reduced churn by 22%.",
      "HealthKit integration turned passive health data into a gentle daily mirror.",
      "The most requested feature — a streak counter — is the one we will never build.",
    ],
    illustration: "alien",
  },
];
