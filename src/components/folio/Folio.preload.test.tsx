/**
 * The book's drawings as the server sends them, through the real next/image:
 * every character is in the page so a turn never shows a blank page, but none
 * is preloaded in the page's head, where it would be fetched ahead of the
 * styles, the scripts and the pictures on screen (React hoists a picture that
 * is not lazy and not low into a preload).
 */
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/lib/analytics", () => ({ EVENTS: { workPageTurned: "work_page_turned" }, track: vi.fn() }));

import { projects } from "@/lib/site/projects";
import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { headOf, preloadedImages } from "@/test/head";
import { Folio } from "./Folio";

const WORDS = resolveCopy({}, HOME_SLOTS);

/** The book as the server sends it. */
const book = () => renderToString(<Folio words={WORDS} />);

describe("the book's drawings, as the server sends them", () => {
  it("has every character in the page, fetched up front at low priority", () => {
    const hidden = book().split('aria-hidden="true"').pop()!;
    const drawings = hidden.match(/<img[^>]*>/g) ?? [];
    expect(drawings.length).toBeGreaterThanOrEqual(projects.length);
    for (const img of drawings) {
      expect(img).toContain('loading="eager"');
      expect(img).toContain('fetchPriority="low"');
    }
  });

  it("preloads none of them in the head", () => {
    expect(preloadedImages(headOf(<Folio words={WORDS} />))).toEqual([]);
  });
});
