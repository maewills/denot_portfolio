/**
 * A page's head tags (its title, description, canonical, Open Graph and the
 * rest) are streamed by Next beside the page, inside a Suspense boundary of
 * their own, and React hoists them into <head>. React only owns them once
 * that boundary has hydrated. A link pressed before then (on a slow phone,
 * a tap as the page wakes) is replayed as a navigation the moment the link
 * itself hydrates, and the head's boundary is thrown away still dehydrated:
 * React never learns the tags in <head> were its own, so it never removes
 * them, and the next page's tags sit beside them for good. Two canonicals
 * then, the old one first, which is the one a phone's Share button reads.
 *
 * `sweepHead` takes those leftovers out after a navigation: a tag that was in
 * the head the server sent, that React does not own, and whose place a tag
 * React does own has taken (the same title, name, property or rel). A tag
 * nobody replaced is left alone, so the season's theme colour, which script
 * keeps in the head and React never draws, stays where it is.
 */

/** The head tags Next's metadata draws. */
export const STREAMED_HEAD = 'title, meta[name], meta[property], link[rel="canonical"], link[rel="alternate"]';

/** The tags the server sent, read before React hydrates anything. */
export function servedHead(doc: Document): Set<Element> {
  return new Set(doc.head.querySelectorAll(STREAMED_HEAD));
}

/** Whether React owns a node: it marks every node it has drawn or hydrated
 *  with keys of its own (`__reactFiber$…`, and `__reactMarker$…` on a
 *  hoisted tag). If a React upgrade renamed them, nothing would read as
 *  owned, no tag would have an owned twin, and nothing would be removed. */
export function reactOwns(node: Element): boolean {
  return Object.keys(node).some((key) => key.startsWith("__react"));
}

/** What a tag is the head's one of: tags with the same place stand in for each other. */
export function placeOf(tag: Element): string {
  const name = tag.tagName.toLowerCase();
  if (name === "title") return "title";
  if (name === "link") return `link ${tag.getAttribute("rel")} ${tag.getAttribute("type") ?? ""} ${tag.getAttribute("hreflang") ?? ""}`;
  return `meta ${tag.getAttribute("name") ?? ""} ${tag.getAttribute("property") ?? ""}`;
}

/** Removes the server's head tags that React has left behind and replaced,
 *  and returns them. */
export function sweepHead(head: ParentNode, served: ReadonlySet<Element>): Element[] {
  const tags = [...head.querySelectorAll(STREAMED_HEAD)];
  const drawn = new Set(tags.filter(reactOwns).map(placeOf));
  const left = tags.filter((tag) => served.has(tag) && !reactOwns(tag) && drawn.has(placeOf(tag)));
  for (const tag of left) tag.remove();
  return left;
}
