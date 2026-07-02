import type { Metadata } from "next";
import { MergeGame } from "@/components/merge-game/MergeGame";

export const metadata: Metadata = {
  title: "Merge Mae — A Playable CV",
  description:
    "A Merge Dragons–style mini game where every merge reveals a real chapter of Megan Williams' CV. Drag, match three, restore the chronicle.",
  openGraph: {
    title: "Merge Mae — A Playable CV",
    description:
      "Merge relics, hatch dragons, and unlock a real CV one discovery at a time.",
    type: "website",
  },
};

export default function MergePage() {
  return <MergeGame />;
}
