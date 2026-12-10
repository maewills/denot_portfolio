// @vitest-environment node
import { describe, expect, it } from "vitest";

import { madeHere, scriptJson } from "./markup";

describe("scriptJson", () => {
  it("writes data as JSON no string in it can close the script with", () => {
    const text = scriptJson({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});

describe("madeHere", () => {
  it("is the markup as it was given", () => {
    expect(madeHere("<b>hi</b>")).toBe("<b>hi</b>");
  });
});
