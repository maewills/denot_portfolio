import { Markup } from "@/components/Markup";
import { scriptJson } from "@/lib/html/markup";

/** Structured data for search engines, as a script the page carries
 *  (`scriptJson`: no string in it can close the script early). */
export function JsonLd({ data }: { data: unknown }) {
  return <Markup as="script" type="application/ld+json" html={scriptJson(data)} />;
}
