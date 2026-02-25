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
    id: "vessel",
    name: "Vessel",
    tagline: "Read it when you're ready.",
    description:
      "A content curation and read-later app with an editor built for slow, intentional reading.",
    year: "2023",
    role: "Product + Frontend",
    stack: ["Next.js", "TypeScript", "Postgres", "Radix UI"],
    problem:
      "Read-later apps are graveyards. Articles arrive with urgency and age badly. Vessel needed to feel like a library, not a backlog.",
    approach:
      "Introduced a Depth tagging system: Quick, Considered, Long-form. Built a distraction-free reader with zero pagination.",
    outcomes: [
      "12,000 paid subscribers at $6/month within year one",
      "Average read completion rate: 74% vs. ~20% industry baseline",
      "Acquired by a productivity platform in 2024",
    ],
    fieldNotes: [
      "The Depth tagging system came from one user interview sentence: 'I just need to know how long it'll take.'",
      "Removing the 'popular' sort reduced anxiety and increased article saves by 28%.",
      "Postgres full-text search covered 99% of search needs — no Algolia overhead.",
    ],
    illustration: "cat",
  },
  {
    id: "ritual",
    name: "Ritual",
    tagline: "Habits without the hustle.",
    description:
      "A daily habit tracker built around consistency over streaks, with a quiet philosophical depth.",
    year: "2023",
    role: "Solo Developer",
    stack: ["SwiftUI", "Swift", "HealthKit", "iCloud"],
    problem:
      "Habit apps are obsessed with streaks. Miss a day and they punish you. Ritual needed to feel like a compass, not a scoreboard.",
    approach:
      "Replaced streaks with Continuity — a rolling 30-day view. Added friction to adding new habits: you must remove one to add one.",
    outcomes: [
      "60% D30 retention — top 5% in the Productivity category",
      "Zero negative reviews about streak loss in 18 months",
      "Featured in 3 productivity newsletters with no PR spend",
    ],
    fieldNotes: [
      "Adding friction to habit creation (remove one to add one) reduced churn by 22%.",
      "HealthKit integration turned passive health data into a gentle daily mirror.",
      "The most requested feature — a streak counter — is the one we will never build.",
    ],
    illustration: "pumpkin",
  },
];
