// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TitleFlight } from "./TitleFlight";

describe("TitleFlight", () => {
  it("adds nothing to the page as it is served: the heading and the logo stand as they are", () => {
    expect(renderToStaticMarkup(<TitleFlight text="Denot" />)).toBe("");
  });
});
