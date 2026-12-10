/**
 * The Sponsor page: a coffee through each tipping page whose address Notion
 * holds (Ko-fi's in its own popup), REPO THEM through GitHub Sponsors, the
 * projects to join in with, and the page's metadata.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { SiteContent } from "@/lib/content/store";

const content = vi.hoisted(() => ({ current: {} as SiteContent }));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => content.current }));
// the page's own frame (nav, footer, motion) is not what is tested here
vi.mock("@/components/chrome/PageFrame", () => ({ PageFrame: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
vi.mock("@/components/KofiPopup", () => ({
  KofiPopup: ({ href, panel, label, className }: { href: string; panel: string; label: string; className: string }) => (
    <button type="button" data-kofi={href} data-panel={panel} className={className}>
      {label}
    </button>
  ),
}));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { GITHUB_SPONSORS, INVOLVED } from "@/lib/site/sponsor";
import SponsorPage, { generateMetadata } from "./page";

function given(links: Record<string, string> = {}, copy: Record<string, string> = {}) {
  content.current = { notes: [], people: [], copy, pictures: {}, links, workOrder: {}, filed: {}, workPictures: {}, artPictures: {}, artOff: [] };
}

async function draw() {
  document.body.innerHTML = renderToStaticMarkup(await SponsorPage());
}

const $ = (selector: string) => document.querySelector(selector);
const $$ = (selector: string) => [...document.querySelectorAll(selector)];

describe("the Sponsor page", () => {
  it("offers no coffee while Notion holds no tipping page's address, and sponsorship still", async () => {
    given();
    await draw();
    expect($("#coffee")).toBeNull();
    expect($(".pg-sponsor-ways")).toBeNull();
    const sponsor = $('[data-support="githubsponsors"]') as HTMLAnchorElement;
    expect(sponsor.getAttribute("href")).toBe(GITHUB_SPONSORS);
    expect(sponsor.getAttribute("data-support-project")).toBe("repothem");
  });

  it("opens Ko-fi's own panel from its button, and links GitHub Sponsors in a new tab, the first way the primary button", async () => {
    given({ "support.way.kofi": "https://ko-fi.com/megan", "support.way.githubsponsors": "https://github.com/sponsors/someone" });
    await draw();
    const kofi = $("[data-kofi]")!;
    expect(kofi.getAttribute("data-kofi")).toBe("https://ko-fi.com/megan");
    expect(kofi.getAttribute("data-panel")).toBe("https://ko-fi.com/megan/?hidefeed=true&widget=true&embed=true&preview=true");
    expect(kofi.className).toContain("btn-primary");
    const github = $('.pg-sponsor-ways [data-support="githubsponsors"]') as HTMLAnchorElement;
    expect(github.getAttribute("href")).toBe("https://github.com/sponsors/someone");
    expect(github.getAttribute("target")).toBe("_blank");
    expect(github.className).toContain("btn-secondary");
    expect(github.getAttribute("aria-label")).toBe(`${DEFAULT_COPY["support.way.githubsponsors"]} (opens in a new tab)`);
    // the sponsor button goes to the same GitHub Sponsors page
    expect($('.pg-sponsors [data-support="githubsponsors"]')?.getAttribute("href")).toBe("https://github.com/sponsors/someone");
  });

  it("passes over an address that is not on the way's own site", async () => {
    given({ "support.way.kofi": "https://evil.example/megan", "support.way.githubsponsors": "http://github.com/sponsors/x" });
    await draw();
    expect($("#coffee")).toBeNull();
    expect($('.pg-sponsors [data-support="githubsponsors"]')?.getAttribute("href")).toBe(GITHUB_SPONSORS);
  });

  it("makes GitHub Sponsors the primary button when it is the only way", async () => {
    given({ "support.way.githubsponsors": "https://github.com/sponsors/someone" });
    await draw();
    expect($("[data-kofi]")).toBeNull();
    expect($$(".pg-sponsor-way")).toHaveLength(1);
    expect($(".pg-sponsor-way")?.className).toContain("btn-primary");
  });

  it("lists each project to get involved with, linking its own page, or the Link Notion moves it to on the same site", async () => {
    given({ "support.involved.deadgoodclub": "https://www.deadgoodclub.com/join", "support.involved.mobilefreemondays": "https://elsewhere.example/pledge" });
    await draw();
    const involved = $$('[data-support="involved"]').map((a) => [a.getAttribute("data-support-project"), a.getAttribute("href"), a.textContent]);
    expect(involved).toEqual([
      ["deadgoodclub", "https://www.deadgoodclub.com/join", DEFAULT_COPY["support.involved.deadgoodclub"]],
      ["mobilefreemondays", INVOLVED[1].url, DEFAULT_COPY["support.involved.mobilefreemondays"]],
    ]);
    // each card leads on to its case study
    expect($("#deadgoodclub .pg-more-link")?.getAttribute("href")).toBe("/work/deadgoodclub");
    // a slip is narrow on a phone: every link in it carries its words in a
    // pencil line of their own, so a line they wrap onto is underlined too
    for (const link of $$(".pg-sponsor-actions a")) {
      expect(link.querySelectorAll(":scope > .pencil-underline"), link.outerHTML).toHaveLength(1);
      expect(link.querySelector(".pencil-underline")?.textContent?.trim()).toBe(link.textContent?.trim());
    }
  });

  it("speaks in Notion's words where it has them", async () => {
    given({}, { "support.ui.title": "Back the work", "support.ui.sponsor.button": "Fund {name}" });
    await draw();
    expect($("h1")?.textContent).toBe("Back the work");
    expect($('.pg-sponsors [data-support="githubsponsors"] .pencil-underline')?.textContent).toMatch(/^Fund /);
  });

  it("tells search engines where the page sits", async () => {
    given();
    await draw();
    const data = JSON.parse($('script[type="application/ld+json"]')!.textContent!) as { "@type": string; itemListElement: { name: string }[] };
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement.at(-1)).toMatchObject({ name: DEFAULT_COPY["jsonld.crumb.support"] });
    expect(JSON.stringify(data)).toContain("https://denot.app/sponsor");
  });
});

describe("generateMetadata", () => {
  it("titles and describes the page in its own words, at /sponsor", async () => {
    given();
    const meta = await generateMetadata();
    expect(meta.title).toBe(DEFAULT_COPY["meta.support.title"]);
    expect(meta.description).toBe(DEFAULT_COPY["meta.support.description"]);
    expect(meta.alternates?.canonical).toBe("/sponsor");
  });
});
