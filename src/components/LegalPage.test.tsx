// @vitest-environment node
/**
 * The frame Privacy and Terms share (LegalPage.tsx), and the two pages drawn
 * in it: their own words in their places, in the same shapes.
 */
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, style }: { href: string; children: ReactNode; style?: React.CSSProperties }) => (
    <a href={href} style={style}>
      {children}
    </a>
  ),
}));
vi.mock("@/lib/content/store", () => ({ getSiteContent: async () => ({ copy: { "terms.title": "Terms, from Notion" } }) }));
vi.mock("@/components/consent/CookieSettingsButton", () => ({ CookieSettingsButton: ({ children }: { children: ReactNode }) => <button>{children}</button> }));

import PrivacyPolicy from "@/app/privacy/page";
import TermsOfService from "@/app/terms/page";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { Labelled, LegalContact, LegalHeading, LegalItem, LegalList, LegalPage, LegalText } from "./LegalPage";

const count = (html: string, piece: string) => html.split(piece).length - 1;

describe("LegalPage", () => {
  const html = renderToStaticMarkup(
    <LegalPage back="Back home" title="The title" footnote="The footnote">
      <LegalHeading>A heading</LegalHeading>
      <LegalText>A paragraph.</LegalText>
      <LegalList>
        <LegalItem>
          <Labelled label="Label:">its words</Labelled>
        </LegalItem>
      </LegalList>
      <LegalContact emailLabel="Email:" email="someone@example.com" websiteLabel="Website:" website="denot.app" />
    </LegalPage>,
  );

  it("frames its sections: the way home, the title, then the flourish and the footnote last", () => {
    expect(html).toMatch(/<a href="\/"[^>]*>← Back home<\/a><h1[^>]*>The title<\/h1>/);
    expect(html).toMatch(/<span class="orn-flourish" aria-hidden="true"[^>]*><\/span><div[^>]*><p>The footnote<\/p><\/div><\/div><\/div><\/main>$/);
    // the page's main landmark, where the skip link goes (SkipLink.tsx)
    expect(html).toMatch(/^<main id="main"/);
    expect(html.indexOf("A heading")).toBeGreaterThan(html.indexOf("The title"));
    expect(html.indexOf("The footnote")).toBeGreaterThan(html.indexOf("denot.app</a>"));
  });

  it("draws each piece as the element it is", () => {
    expect(html).toMatch(/<h2 style="[^"]*font-size:1\.8rem[^"]*">A heading<\/h2>/);
    expect(html).toContain('<p style="margin-bottom:1.5rem">A paragraph.</p>');
    expect(html).toContain('<ul style="margin-bottom:1.5rem;padding-left:1.5rem"><li style="margin-bottom:0.5rem"><strong>Label:</strong> its words</li></ul>');
  });

  it("ends the Contact section with the address to write to and the site's own", () => {
    expect(html).toContain('<strong>Email:</strong> someone@example.com<br/><strong>Website:</strong> <a href="https://denot.app" style="color:var(--color-ink)">denot.app</a>');
  });
});

describe("the Privacy and Terms pages", () => {
  it("draw their own words in the frame, a heading for every section", async () => {
    const privacy = renderToStaticMarkup(await PrivacyPolicy());
    const terms = renderToStaticMarkup(await TermsOfService());
    expect(privacy).toContain(`<h1`);
    expect(privacy).toContain(DEFAULT_COPY["privacy.title"]);
    expect(privacy).toContain(DEFAULT_COPY["privacy.footnote"]);
    expect(privacy).toContain(`<strong>${DEFAULT_COPY["legal.email.label"]}</strong> ${DEFAULT_COPY["privacy.contact.email"]}`);
    expect(count(privacy, "<h2")).toBe(7);
    expect(privacy).toContain("<code>_ga</code>");
    expect(privacy).toContain(`<button>${DEFAULT_COPY["cookie.settings"]}</button>`);
    // Notion's words win over the code's
    expect(terms).toContain("Terms, from Notion");
    expect(terms).not.toContain(`>${DEFAULT_COPY["terms.title"]}<`);
    expect(terms).toContain(`<strong>${DEFAULT_COPY["legal.updated.label"]}</strong> ${DEFAULT_COPY["terms.updated"]}`);
    expect(terms).toContain(DEFAULT_COPY["terms.footnote"]);
    expect(count(terms, "<h2")).toBe(9);
    for (const page of [privacy, terms]) expect(count(page, "<h1")).toBe(1);
  });
});
