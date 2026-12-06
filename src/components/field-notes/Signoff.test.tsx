/**
 * The mark a note ends on (src/components/field-notes/Signoff.tsx): her
 * handwriting between two rules, ornament a screen reader skips.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Signoff } from "./Signoff";

describe("Signoff", () => {
  it("writes the mark in her hand between two rules, hidden from screen readers", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Signoff mark="xo D" />);
    const root = host.firstElementChild!;
    expect(root.className).toBe("fn-signoff");
    expect(root.getAttribute("aria-hidden")).toBe("true");
    const parts = [...root.children].map((el) => el.className);
    expect(parts).toEqual(["fn-signoff-line", "handwritten fn-signoff-mark", "fn-signoff-line"]);
    expect(root.children[1].textContent).toBe("xo D");
    // each letter is its own stroke; the space is not
    expect(root.querySelectorAll(".hw-letter")).toHaveLength(3);
  });
});
