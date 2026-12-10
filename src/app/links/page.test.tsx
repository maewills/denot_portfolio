/**
 * The Links page as a Page row's body has it (src/lib/pages/page-words.ts):
 * each button's words on its own address, and the About row's roles.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";
import type { SiteCopy } from "@/lib/copy/slots";
import type { ReadBlock } from "@/lib/notion/blocks";
import { readPageBody } from "@/lib/pages/page-body";
import type { PageBody } from "@/lib/pages/page-lines";
import { BIO_LINKS } from "@/lib/site/links";
import { withPageBodies } from "@/lib/pages/page-words";
import { CV_PATH } from "@/lib/site/person";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the frame (nav, footer) and the moving landscape are drawn and tested on their own
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/links/BioScene", () => ({ BioScene: () => null }));
vi.mock("@/components/links/BioMotion", () => ({ BioMotion: () => null }));

let n = 0;
const block = (type: string, text: string): ReadBlock => ({ id: `b${++n}`, type, [type]: { rich_text: [{ plain_text: text }] } }) as unknown as ReadBlock;
const p = (text: string) => block("paragraph", text);
const li = (text: string) => block("bulleted_list_item", text);
const body = (...blocks: ReadBlock[]): PageBody => readPageBody(blocks);

/** The page as it renders, with these Page rows' bodies over this Site Copy. */
async function draw(bodies: Record<string, PageBody>, copy: SiteCopy = {}) {
  content.current = { notes: [], people: [], copy: withPageBodies(copy, bodies), pictures: {}, links: {}, workOrder: {}, workPictures: {}, filed: {}, artPictures: {}, artOff: [] };
  const mod = await import("./page");
  document.body.innerHTML = renderToStaticMarkup(await mod.default());
}

const texts = (selector: string, root: ParentNode = document) => [...root.querySelectorAll(selector)].map((el) => el.textContent);

afterEach(() => vi.resetModules());

describe("the Links page", () => {
  it("draws each button's words on its own address, whatever order the body tells them in", async () => {
    await draw({
      links: body(li("Say hello: Write any time"), li("A new button: with nowhere to go"), li("my cv: Read it all")),
      about: body(p("Roles: Maker, Writer")),
    });
    const buttons = [...document.querySelectorAll(".bio-links a")];
    expect(buttons.map((a) => a.getAttribute("href"))).toEqual(BIO_LINKS.map((link) => link.href));
    const cv = buttons.find((a) => a.getAttribute("href") === CV_PATH)!;
    expect(cv.querySelector(".bio-link-label")?.textContent).toBe("my cv");
    expect(cv.querySelector(".bio-link-note")?.textContent).toBe("Read it all");
    expect(buttons.find((a) => a.getAttribute("href")?.startsWith("mailto:"))?.querySelector(".bio-link-note")?.textContent).toBe("Write any time");
    expect(document.body.textContent).not.toContain("A new button");
    // the rest as the code has them
    expect(texts(".bio-link-label")).toEqual(BIO_LINKS.map((link) => (link.href === CV_PATH ? "my cv" : link.label)));
    // each label's words underlined in pencil line by line, as the button lifts
    expect(texts(".bio-link-label > .bio-link-words")).toEqual(texts(".bio-link-label"));
    // and the roles under her name are the About row's
    expect(document.querySelector(".bio-roles")?.textContent).toBe("Maker · Writer");
  });
});
