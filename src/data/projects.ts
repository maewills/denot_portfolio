import { Project } from "@/types";

export const projects: Project[] = [
  {
    id: "stillwater",
    name: "Stillwater",
    tagline: "A journaling app that doesn't demand your attention.",
    description:
      "Calm mood tracking and journaling for iOS. No streaks, no nudges — just a quiet daily practice.",
    year: "2024",
    role: "Design + iOS Development",
    stack: ["Swift", "SwiftUI", "CoreData", "CloudKit"],
    problem:
      "Most journaling apps punish you for missing a day. Stillwater needed to feel more like a meditation cushion than a to-do list.",
    approach:
      "Removed all streak mechanics. Designed a single daily entry with minimal prompts. Applied a 3-tap maximum rule for any action in the app.",
    outcomes: [
      "4.9★ App Store rating across 1,200+ reviews",
      "40% week-4 retention — 2× the category average",
      "Featured in App Store: 'Apps We Love'",
    ],
    fieldNotes: [
      "Removing features is faster than adding them. The first cut was 60% of the original spec.",
      "Users report the absence of streaks as the app's most meaningful feature.",
      "SwiftUI's animation APIs made the tactile entry transitions feel handmade without a single line of UIKit.",
    ],
    illustration: "ghost",
  },
  {
    id: "meridian",
    name: "Meridian",
    tagline: "Waypoints for the wandering mind.",
    description:
      "A minimal navigation tool for walkers and cyclists that keeps the map out of the way.",
    year: "2024",
    role: "Product + Full Stack",
    stack: ["React Native", "TypeScript", "MapKit", "Supabase"],
    problem:
      "Navigation apps are designed for cars. Pedestrians needed something that whispers directions rather than shouting them.",
    approach:
      "Haptic-first navigation with a heads-down map mode. Designed the UI to be usable with one glance and one thumb.",
    outcomes: [
      "35,000 active users in 6 months post-launch",
      "App Store 'Best of' shortlist, Navigation category",
      "Average session: 38 min — significantly above category norm",
    ],
    fieldNotes: [
      "Haptic feedback reduced screen-on time by 60% in user testing.",
      "The hardest design decision: making the map disappear. Users thanked us for it.",
      "Supabase real-time subscriptions made collaborative route-sharing surprisingly simple.",
    ],
    illustration: "moon",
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
