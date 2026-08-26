import type { Metadata } from "next";
import { MergeGame } from "@/components/merge-game/MergeGame";

export const metadata: Metadata = {
  title: "Merge Me:gan — A Playable CV",
  description:
    "A Merge Dragons–style portfolio game: hatch dragon lines, heal a fogged career map, and uncover Megan Williams' story one merge at a time.",
  alternates: {
    canonical: "/merge",
  },
  keywords: [
    "Megan Williams",
    "Mae Wills",
    "playable CV",
    "interactive resume",
    "merge game",
    "Starboard Manifest",
    "Denot",
  ],
  openGraph: {
    title: "Merge Me:gan — A Playable CV",
    description:
      "Merge your way through Megan Williams' career story — eggs, dragons, and a map that heals as you play.",
    type: "website",
  },
};

export default function MergePage() {
  return <MergeGame />;
}
