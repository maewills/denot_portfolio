import type { Metadata } from "next";

import { HomePage } from "@/components/home/HomePage";
import { getSiteContent } from "@/lib/content/store";
import { pageMetadata } from "@/lib/seo/metadata";
import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { bookOrder } from "@/lib/site/book";
import { workShots } from "@/lib/content/work-pictures";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

/** The site's metadata (layout.tsx), with the home page's own share picture
 *  when its `meta.home.image` row has one. */
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getSiteContent(), "home", "/");
}

export default async function Home() {
  const content = await getSiteContent();
  // the book's case studies, in the order set in Notion (src/lib/site/book.ts)
  const book = bookOrder(content.workOrder).map((project) => project.id);
  // and their pictures set in Notion (src/lib/site/shots.ts)
  return <HomePage words={resolveCopy(content.copy, HOME_SLOTS)} book={book} shots={workShots(content)} />;
}
