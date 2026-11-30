import type { Metadata } from "next";
import { MergeGame } from "@/components/merge-game/MergeGame";
import { getSiteContent } from "@/lib/content/store";
import { mergeMetadata } from "@/lib/copy/metadata";
import { resolveCopy } from "@/lib/copy/slots";
import { MERGE_SLOTS } from "@/lib/copy/surfaces";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return mergeMetadata(await getSiteContent());
}

export default async function MergePage() {
  return <MergeGame words={resolveCopy((await getSiteContent()).copy, MERGE_SLOTS)} />;
}
