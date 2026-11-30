import type { MetadataRoute } from "next";

import { liveNotes, noteDate, noteUrl, tags, tagUrl } from "@/lib/field-notes/select";
import { projects, workUrl } from "@/data/projects";
import { getFieldNotes } from "@/lib/field-notes/store";

/** Field Notes changes from Notion, so the sitemap is drawn again within the minute. */
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://denot.app";
  const notes = liveNotes((await getFieldNotes()).notes);
  return [
    {
      url: `${base}/`,
      changeFrequency: "monthly",
      priority: 1,
    },
    ...projects.map((project) => ({
      url: `${base}${workUrl(project)}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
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
