/**
 * A page asked for something the content does not have. That is a 404,
 * unless Notion could not be read at all (`unread`, ./store.ts): then the
 * note may be sitting in Notion, and the page fails instead, as a note whose
 * body cannot be read does. Inside an incremental render a failure keeps the
 * last good page being served, where a 404 would replace it; a first visit
 * lands on src/app/error.tsx.
 */
import { notFound } from "next/navigation";

import type { SiteContent } from "./store";

export function noSuchPage(content: Pick<SiteContent, "unread">): never {
  if (content.unread) throw new Error("Notion could not be read, so a missing page cannot be told from an unread one");
  notFound();
}
