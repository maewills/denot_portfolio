/** The marks: every name the site can give has one, drawn in the text's colour and hidden from screen readers. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ICON_NAMES, type IconName } from "@/lib/site/icons";
import { ICONS, SocialIcon } from "./SocialIcon";

const svg = (name: IconName, props: { className?: string; size?: string | number } = {}) =>
  new DOMParser().parseFromString(renderToStaticMarkup(<SocialIcon name={name} {...props} />), "image/svg+xml").documentElement;

describe("SocialIcon", () => {
  it("has a mark for every icon name but mail, which it draws itself", () => {
    expect(Object.keys(ICONS).sort()).toEqual(ICON_NAMES.filter((n) => n !== "mail").sort());
    for (const path of Object.values(ICONS)) expect(path).toMatch(/^M/);
  });

  it("draws a brand mark as one filled outline in the current colour", () => {
    for (const name of ICON_NAMES.filter((n) => n !== "mail")) {
      const mark = svg(name);
      const paths = mark.getElementsByTagName("path");
      expect(paths, name).toHaveLength(1);
      expect(paths[0].getAttribute("d")).toBe(ICONS[name as Exclude<IconName, "mail">]);
      expect(paths[0].getAttribute("fill")).toBe("currentColor");
      expect(mark.getAttribute("data-icon")).toBe(name);
    }
  });

  it("draws mail as an envelope in strokes, unfilled", () => {
    const mark = svg("mail");
    const g = mark.getElementsByTagName("g")[0];
    expect(g.getAttribute("fill")).toBe("none");
    expect(g.getAttribute("stroke")).toBe("currentColor");
    expect(mark.getElementsByTagName("rect")).toHaveLength(1);
    expect(mark.getElementsByTagName("path")).toHaveLength(1);
  });

  it("is decoration: hidden, not focusable, sized to the text unless told otherwise", () => {
    const mark = svg("github");
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.getAttribute("focusable")).toBe("false");
    expect(mark.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(mark.getAttribute("width")).toBe("1em");
    expect(mark.getAttribute("height")).toBe("1em");
    const sized = svg("github", { size: 32, className: "pg-follow-icon" });
    expect(sized.getAttribute("width")).toBe("32");
    expect(sized.getAttribute("height")).toBe("32");
    expect(sized.getAttribute("class")).toBe("pg-follow-icon");
  });
});
