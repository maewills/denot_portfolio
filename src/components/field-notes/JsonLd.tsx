/** Structured data for search engines, as a script the page carries. `<` is
 *  escaped so no string in it (a note's title) can close the script early. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
