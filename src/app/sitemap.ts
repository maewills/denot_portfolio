import type { MetadataRoute } from "next";

import { liveNotes, noteDate, noteUrl, tags, tagUrl } from "@/lib/field-notes/select";
import { projects, workUrl } from "@/data/projects";
import { getSiteContent } from "@/lib/content/store";
import { FACTS_UPDATED } from "@/lib/site/person";
import { ENTRIES, entryUrl } from "@/lib/site/portfolio";

/** Field Notes changes from Notion, so the sitemap is drawn again within the minute. */
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://denot.app";
  const notes = liveNotes((await getSiteContent()).notes);
  return [
    {
      url: `${base}/`,
      changeFrequency: "monthly",
      priority: 1,
    },
    { url: `${base}/about`, lastModified: FACTS_UPDATED, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/work`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/cv`, lastModified: FACTS_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/art`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/links`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/sponsor`, changeFrequency: "monthly", priority: 0.5 },
    ...projects.map((project) => ({
      url: `${base}${workUrl(project)}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    // the other work's case studies; client work's is left out of search (src/lib/copy/metadata.ts)
    ...ENTRIES.filter((entry) => !entry.clientWork).map((entry) => ({
      url: `${base}${entryUrl(entry)}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    {
      url: `${base}/merge`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${base}/privacy`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${base}/terms`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${base}/field-notes`,
      changeFrequency: "weekly",
      priority: 0.8,
      ...(notes[0] ? { lastModified: notes[0].lastEdited || noteDate(notes[0]) } : {}),
    },
    ...notes.map((note) => ({
      url: `${base}${noteUrl(note)}`,
      lastModified: note.lastEdited || noteDate(note),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...tags(notes).map((tag) => ({
      url: `${base}${tagUrl(tag.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.3,
    })),
  ];
}
