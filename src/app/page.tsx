import type { Metadata } from "next";

import { HomePage } from "@/components/HomePage";
import { getSiteContent } from "@/lib/content/store";
import { pageMetadata } from "@/lib/copy/metadata";
import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { bookOrder } from "@/lib/site/book";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

/** The site's metadata (layout.tsx), with the home page's own share picture
 *  when its `meta.home.image` row has one. */
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getSiteContent(), "home", "/");
}

export default async function Home() {
  const { copy, workOrder } = await getSiteContent();
  // the book's case studies, in the order set in Notion (src/lib/site/book.ts)
  const book = bookOrder(workOrder).map((project) => project.id);
  return <HomePage words={resolveCopy(copy, HOME_SLOTS)} book={book} />;
}
