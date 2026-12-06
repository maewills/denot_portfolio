/**
 * The library card that closes the About section: a slip listing her address
 * then her profiles, each beside a date stamp, signed, in its pocket.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { PERSON, PROFILES } from "@/lib/site/person";
import { LibraryCard } from "./LibraryCard";

const WORDS = resolveCopy({}, HOME_SLOTS);

const card = (words = WORDS) => {
  const doc = new DOMParser().parseFromString(renderToStaticMarkup(<LibraryCard words={words} />), "text/html");
  return doc.querySelector(".pocket")!;
};

describe("LibraryCard", () => {
  it("lists her address first, then her profiles in their order, each in its own words", () => {
    const links = [...card().querySelectorAll<HTMLAnchorElement>(".slip-link")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([`mailto:${PERSON.email}`, ...PROFILES.map((p) => p.href)]);
    expect(links.map((a) => a.textContent)).toEqual([WORDS["footer.links.email"], ...PROFILES.map((p) => WORDS[`profile.social.${p.id}.label`])]);
  });

  it("opens a profile apart, marked as hers and named for social_clicked; the address is a plain link", () => {
    const [mail, ...profiles] = [...card().querySelectorAll<HTMLAnchorElement>(".slip-link")];
    expect(mail.hasAttribute("target")).toBe(false);
    expect(mail.hasAttribute("rel")).toBe(false);
    expect(mail.hasAttribute("data-social")).toBe(false);
    profiles.forEach((a, i) => {
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("me noopener");
      expect(a.getAttribute("data-social")).toBe(PROFILES[i].id);
    });
  });

  it("stamps each row with a date, hidden from screen readers, in brown or black", () => {
    const stamps = [...card().querySelectorAll(".stamp-date")];
    expect(stamps).toHaveLength(PROFILES.length + 1);
    expect(stamps.map((s) => s.textContent)).toEqual(["26·06·24", "06·07·25", "14·01·26", "12·11·26", "30·11·26"].slice(0, stamps.length));
    for (const stamp of stamps) {
      expect(stamp.parentElement!.getAttribute("aria-hidden")).toBe("true");
      expect(stamp.textContent).toMatch(/^[\d·]+$/);
    }
    expect(stamps[1].className).toBe("stamp stamp-date stamp-black stamp-tilt");
  });

  it("is headed, signed, labelled and bookplated in its slots' words", () => {
    const words = { ...WORDS, "about.card.title": "Post to", "about.card.label": "Shelf 9", "footer.sigil": "M.W.", "ex.bookplate.top": "Ex libris" };
    const pocket = card(words);
    expect(pocket.querySelector(".slip-head")!.textContent).toBe("Post to");
    expect(pocket.querySelector(".pocket-label")!.textContent).toBe("Shelf 9");
    expect(pocket.querySelector(".slip-signature")!.textContent).toContain("M.W.");
    expect(pocket.querySelector(".slip")!.getAttribute("data-track-location")).toBe("library-card");
    expect([...pocket.querySelectorAll(".pocket-front textPath")].map((t) => t.textContent)).toEqual(["Ex libris", WORDS["ex.bookplate.bottom"]]);
  });
});
