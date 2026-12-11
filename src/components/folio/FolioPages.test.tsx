/**
 * The book's pages: the plate and figure on the left, the story on the
 * right, the whole work on a phone. A live page links and turns; its copy on
 * a turning page says the same in plain text.
 */
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt, loading }: { src: string; alt: string; loading?: "eager" | "lazy" }) => <img src={src} alt={alt} loading={loading} />,
}));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    "aria-label": label,
    "aria-describedby": describedBy,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
    "aria-label"?: string;
    "aria-describedby"?: string;
  }) => (
    <a href={href} className={className} aria-label={label} aria-describedby={describedBy}>
      {children}
    </a>
  ),
}));

import { resolveCopy } from "@/lib/copy/slots";
import { HOME_SLOTS } from "@/lib/copy/surfaces";
import { makeT } from "@/lib/copy/words";
import { illustrationFor } from "@/lib/site/illustrations";
import type { Project } from "@/lib/site/project-types";
import { projects } from "@/lib/site/projects";
import styles from "./Folio.module.css";
import { BlankPage, PhonePage, ShotPage, StoryPage } from "./FolioPages";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const t = makeT(resolveCopy({}, HOME_SLOTS));

const WORK: Project = {
  ...projects[0],
  name: "Lantern",
  tagline: "A reading app",
  year: "2025",
  role: "Founder",
  hook: "Reading by lamplight.",
  problem: "Too dark to read.",
  shotCaption: "the reader view",
  site: { url: "https://lantern.example/", label: "lantern.example" },
  shots: { desktop: { src: "/work/lantern.png", alt: "Lantern on a desktop", width: 1600, height: 1000 } },
  proof: { figure: "28%", caption: "more pages read" },
};
const NEXT: Project = { ...projects[1], name: "Owl Post" };

const page = (node: ReactNode) => new DOMParser().parseFromString(renderToStaticMarkup(node), "text/html").body.firstElementChild as HTMLElement;
const cls = (name: keyof typeof styles) => `.${styles[name]}`;

describe("ShotPage", () => {
  it("numbers the plate in roman, of the book's length, and names the screen shown", () => {
    const left = page(<ShotPage project={WORK} index={1} count={5} t={t} />);
    expect(left.querySelector(cls("eyebrow"))!.textContent).toBe("Page II of V");
    expect(left.querySelector(cls("cap"))!.textContent).toBe("Fig. II: Lantern, the reader view");
  });

  it("with no screenshots yet names the work alone, and its frames say so", () => {
    const left = page(<ShotPage project={{ ...WORK, shots: undefined }} index={0} count={1} t={t} />);
    expect(left.querySelector(cls("cap"))!.textContent).toBe("Fig. I: Lantern");
    expect(left.textContent).toContain("Coming soon");
  });

  it("links out to the live work in a new tab, named for a screen reader", () => {
    const visit = page(<ShotPage project={WORK} index={0} count={1} t={t} />).querySelector<HTMLAnchorElement>(cls("visit"))!;
    expect(visit.tagName).toBe("A");
    expect(visit.getAttribute("href")).toBe("https://lantern.example/");
    expect(visit.getAttribute("target")).toBe("_blank");
    expect(visit.getAttribute("rel")).toBe("noopener noreferrer");
    expect(visit.getAttribute("aria-label")).toBe("Visit lantern.example (opens in a new tab)");
    expect(visit.textContent).toBe("Visit lantern.example");
  });

  it("on a turning page's copy says it in plain text and loads its pictures at once", () => {
    const copy = page(<ShotPage project={WORK} index={0} count={1} t={t} interactive={false} />);
    expect(copy.querySelector("a")).toBeNull();
    expect(copy.querySelector(cls("visit"))!.tagName).toBe("SPAN");
    const imgs = [...copy.querySelectorAll("img")];
    expect(imgs.length).toBeGreaterThan(0);
    for (const img of imgs) expect(img.getAttribute("loading")).toBe("eager");
    for (const img of page(<ShotPage project={WORK} index={0} count={1} t={t} />).querySelectorAll("img")) expect(img.getAttribute("loading")).toBe("lazy");
  });

  it("has no way out for work with no live site", () => {
    expect(page(<ShotPage project={{ ...WORK, site: undefined }} index={0} count={1} t={t} />).querySelector(cls("visit"))).toBeNull();
  });

  it("stands the work's character in front of its shots, dressed for autumn on the server", () => {
    const mascot = page(<ShotPage project={WORK} index={0} count={1} t={t} />).querySelector<HTMLImageElement>(`${cls("stagebox")} > img`)!;
    expect(mascot.getAttribute("src")).toBe(illustrationFor(WORK, "autumn").src);
    expect(mascot.getAttribute("alt")).toBe("");
  });
});

describe("StoryPage", () => {
  it("tells the work: running head, name, its line, hook, the problem and the proof", () => {
    const right = page(<StoryPage project={WORK} index={2} count={5} t={t} next={NEXT} />);
    expect(right.querySelector(cls("running"))!.textContent).toBe(`${t("book.running")}III`);
    expect(right.querySelector("h3")!.textContent).toBe("Lantern");
    expect(right.querySelector(cls("meta"))!.textContent).toBe("A reading app · 2025 · Founder");
    expect(right.querySelector(cls("hook"))!.textContent).toBe("Reading by lamplight.");
    expect(right.querySelector(cls("lbl"))!.textContent).toBe(t("book.problem.label"));
    expect(right.textContent).toContain("Too dark to read.");
    expect(right.querySelector(`${cls("proof")} b`)!.textContent).toBe("28%");
    expect(right.querySelector(`${cls("proof")} span`)!.textContent).toBe("more pages read");
  });

  it("shows what proof there is, and no box with none", () => {
    expect(page(<StoryPage project={{ ...WORK, proof: { figure: "", caption: "" } }} index={0} count={1} t={t} />).querySelector(cls("proof"))).toBeNull();
    const caption = page(<StoryPage project={{ ...WORK, proof: { figure: "", caption: "loved" } }} index={0} count={1} t={t} />).querySelector(cls("proof"))!;
    expect(caption.querySelector("b")).toBeNull();
    expect(caption.textContent).toBe("loved");
  });

  it("links to the case study and turns to the next work from its foot", () => {
    const onNext = vi.fn();
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    act(() => root.render(<StoryPage project={WORK} index={0} count={2} t={t} next={NEXT} onNext={onNext} />));
    const read = host.querySelector<HTMLAnchorElement>(cls("read"))!;
    expect(read.getAttribute("href")).toBe(`/work/${WORK.id}`);
    // each is named by its own words, so a voice command for what is on the screen finds it (WCAG 2.5.3)
    expect(read.getAttribute("aria-label")).toBeNull();
    expect(read.textContent).toBe(t("book.read"));
    // and the case study is described by the work's name, the page's heading
    expect(host.querySelector(`[id="${read.getAttribute("aria-describedby")}"]`)).toBe(host.querySelector("h3"));
    const next = host.querySelector<HTMLButtonElement>(`button${cls("catch")}`)!;
    expect(next.getAttribute("aria-label")).toBeNull();
    // a space between "Next" and the name, so a screen reader parts them
    expect(next.textContent).toBe(`${t("book.catch.next")} Owl Post`);
    act(() => next.click());
    expect(onNext).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
    host.remove();
  });

  it("ends the book with Finis on the last work", () => {
    const end = page(<StoryPage project={WORK} index={0} count={1} t={t} />).querySelector(cls("catchEnd"))!;
    expect(end.tagName).toBe("SPAN");
    expect(end.textContent).toBe(`${t("book.catch.end")} ${t("book.catch.finis")}`);
  });

  it("on a turning page's copy names the next work in plain text, with nothing to press", () => {
    const copy = page(<StoryPage project={WORK} index={0} count={2} t={t} next={NEXT} interactive={false} />);
    expect(copy.querySelector("a, button")).toBeNull();
    expect(copy.querySelector(cls("read"))!.textContent).toBe(t("book.read"));
    expect(copy.querySelector(cls("catchEnd"))!.textContent).toBe(`${t("book.catch.next")} Owl Post`);
  });
});

describe("PhonePage", () => {
  it("puts the whole work on one page: plate and year, shots, name, hook, the way out and the foot", () => {
    const phone = page(<PhonePage project={WORK} index={0} count={3} t={t} next={NEXT} />);
    expect(phone.querySelector(cls("running"))!.textContent).toBe("Page I of III2025");
    expect(phone.querySelector(cls("stagebox"))).not.toBeNull();
    expect(phone.querySelector("h3")!.textContent).toBe("Lantern");
    expect(phone.querySelector(cls("hook"))!.textContent).toBe("Reading by lamplight.");
    expect(phone.querySelector(`a${cls("visit")}`)).not.toBeNull();
    expect(phone.querySelector(`button${cls("catch")}`)).not.toBeNull();
    const read = phone.querySelector(`a${cls("read")}`)!;
    expect(phone.querySelector(`[id="${read.getAttribute("aria-describedby")}"]`)).toBe(phone.querySelector("h3"));
  });
});

describe("BlankPage", () => {
  it("is a page with nothing on it", () => {
    const blank = page(<BlankPage />);
    expect(blank.className).toContain(styles.blank);
    expect(blank.innerHTML).toBe("");
  });
});
