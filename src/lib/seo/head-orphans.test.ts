// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";

import { placeOf, reactOwns, servedHead, sweepHead } from "./head-orphans";

/** Marks a node as React marks the nodes it draws (a key of its own). */
const own = <T extends Element>(node: T): T => Object.assign(node, { "__reactFiber$test": {} });

function tag(html: string): Element {
  const holder = document.createElement("template");
  holder.innerHTML = html;
  return holder.content.firstElementChild!;
}

const add = (html: string, owned = false) => {
  const node = tag(html);
  document.head.append(owned ? own(node) : node);
  return node;
};

const head = () => [...document.head.children].map((node) => node.outerHTML);

describe("the head React leaves behind after a link pressed as the page woke", () => {
  let served: Set<Element>;

  beforeEach(() => {
    document.head.innerHTML = "";
    // the index as the server sent it
    add("<title>Field Notes · Denot</title>");
    add('<meta name="description" content="Notes">');
    add('<link rel="canonical" href="https://denot.app/field-notes">');
    add('<meta property="og:type" content="website">');
    add('<link rel="alternate" type="application/rss+xml" href="https://denot.app/field-notes/rss.xml">');
    // kept in the head by the season's script; React never draws it
    add('<meta name="theme-color" content="#ECDBA9">');
    served = servedHead(document);
  });

  it("takes out the server's tags whose place the next page's own have taken, and nothing else", () => {
    add("<title>Haunting the grid · Field Notes · Denot</title>", true);
    add('<meta name="description" content="A grid">', true);
    add('<link rel="canonical" href="https://denot.app/field-notes/haunting-the-grid">', true);
    add('<meta property="og:type" content="article">', true);
    const gone = sweepHead(document.head, served).map((node) => node.outerHTML);
    expect(gone).toEqual([
      "<title>Field Notes · Denot</title>",
      '<meta name="description" content="Notes">',
      '<link rel="canonical" href="https://denot.app/field-notes">',
      '<meta property="og:type" content="website">',
    ]);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.head.querySelector('link[rel="canonical"]')!.getAttribute("href")).toBe("https://denot.app/field-notes/haunting-the-grid");
    // nobody drew a feed link or a theme colour in their place: both stay
    expect(head()).toContain('<meta name="theme-color" content="#ECDBA9">');
    expect(head()).toContain('<link rel="alternate" type="application/rss+xml" href="https://denot.app/field-notes/rss.xml">');
  });

  it("leaves the head alone while the server's tags are still waiting to hydrate", () => {
    const before = head();
    expect(sweepHead(document.head, served)).toEqual([]);
    expect(head()).toEqual(before);
  });

  it("never takes out a tag React owns, nor one the server did not send", () => {
    for (const node of served) own(node);
    add('<meta name="description" content="A grid">', true);
    // put there later by somebody else (a browser extension)
    const extension = add('<meta property="og:type" content="extension">');
    add('<meta property="og:type" content="article">', true);
    expect(sweepHead(document.head, served)).toEqual([]);
    expect(extension.isConnected).toBe(true);
  });

  it("removes nothing if React's marks cannot be read (an upgrade that renamed them)", () => {
    add('<link rel="canonical" href="https://denot.app/field-notes/haunting-the-grid">');
    expect(sweepHead(document.head, served)).toEqual([]);
  });
});

describe("a head tag's place", () => {
  it("is its title, its name or property, or its rel with the kind of thing it links", () => {
    expect(placeOf(tag("<title>A</title>"))).toBe(placeOf(tag("<title>B</title>")));
    expect(placeOf(tag('<meta property="og:image" content="a">'))).toBe(placeOf(tag('<meta property="og:image" content="b">')));
    expect(placeOf(tag('<meta property="og:image" content="a">'))).not.toBe(placeOf(tag('<meta property="og:image:alt" content="a">')));
    expect(placeOf(tag('<meta name="description" content="a">'))).not.toBe(placeOf(tag('<meta property="description" content="a">')));
    expect(placeOf(tag('<link rel="alternate" type="application/rss+xml" href="/a">'))).not.toBe(placeOf(tag('<link rel="alternate" hreflang="fr" href="/a">')));
    expect(placeOf(tag('<link rel="canonical" href="/a">'))).toBe(placeOf(tag('<link rel="canonical" href="/b">')));
  });

  it("is React's when React has marked it", () => {
    expect(reactOwns(tag("<title>A</title>"))).toBe(false);
    expect(reactOwns(own(tag("<title>A</title>")))).toBe(true);
    expect(reactOwns(Object.assign(tag("<title>A</title>"), { "__reactMarker$x": true }))).toBe(true);
  });
});
