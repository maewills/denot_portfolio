// @vitest-environment node
/**
 * The three typefaces, as src/app/fonts.ts asks next/font for them. next/font
 * swaps each call for a stylesheet at build time and the import is empty at
 * runtime, so the calls are recorded here, then handed to next/font's own
 * checks to get the one request the build makes to Google Fonts for each.
 * That request is the only one: visitors get the files from the site itself
 * (e2e/site-pages.spec.ts holds that no page asks Google for anything).
 */
import { getFontAxes } from "next/dist/compiled/@next/font/dist/google/get-font-axes";
import { getGoogleFontsUrl } from "next/dist/compiled/@next/font/dist/google/get-google-fonts-url";
import { validateGoogleFontFunctionCall } from "next/dist/compiled/@next/font/dist/google/validate-google-font-function-call";
import { describe, expect, it, vi } from "vitest";

import { fontVariables } from "./fonts";

const calls = vi.hoisted(() => new Map<string, Record<string, unknown>>());

vi.mock("next/font/google", () => {
  const loader = (name: string) => (options: Record<string, unknown>) => {
    calls.set(name, options);
    return { className: `${name}-className`, variable: `${name}-variable`, style: { fontFamily: name } };
  };
  return { Fraunces: loader("Fraunces"), Ysabeau_Office: loader("Ysabeau_Office"), Reenie_Beanie: loader("Reenie_Beanie") };
});

/** What next/font makes of a call: its checked options and the stylesheet it fetches at build time. */
const built = (loader: string) => {
  const options = validateGoogleFontFunctionCall(loader, calls.get(loader));
  const axes = getFontAxes(options.fontFamily, options.weights, options.styles, options.selectedVariableAxes);
  return { options, url: getGoogleFontsUrl(options.fontFamily, axes, options.display) };
};

describe("the site's typefaces (src/app/fonts.ts)", () => {
  it("are Fraunces, Ysabeau Office and Reenie Beanie, and nothing else", () => {
    expect([...calls.keys()].sort()).toEqual(["Fraunces", "Reenie_Beanie", "Ysabeau_Office"]);
  });

  it("define a variable each, all three on the one class list <html> takes", () => {
    expect(calls.get("Fraunces")?.variable).toBe("--font-fraunces");
    expect(calls.get("Ysabeau_Office")?.variable).toBe("--font-ysabeau-office");
    expect(calls.get("Reenie_Beanie")?.variable).toBe("--font-reenie-beanie");
    expect(fontVariables).toBe("Fraunces-variable Ysabeau_Office-variable Reenie_Beanie-variable");
  });

  it("swap in when they arrive, so text is never held back for them", () => {
    for (const loader of calls.keys()) expect(built(loader).options.display).toBe("swap");
  });

  it("take Fraunces whole: variable, roman and italic, with its optical size and softness", () => {
    // The page used to ask Google for the same axes with weight cut to 300..900;
    // the variable font carries 100..900, and the site sets 300 to 900.
    expect(built("Fraunces").url).toBe(
      "https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,100..900,0..100;1,9..144,100..900,0..100&display=swap",
    );
  });

  it("take Ysabeau Office variable, roman and italic", () => {
    // weight 1..1000 in the font; the site sets 300 to 700
    expect(built("Ysabeau_Office").url).toBe(
      "https://fonts.googleapis.com/css2?family=Ysabeau+Office:ital,wght@0,1..1000;1,1..1000&display=swap",
    );
  });

  it("take the pencil's one weight, with a handwriting face, not a resized Arial, standing in", () => {
    const { options, url } = built("Reenie_Beanie");
    expect(url).toBe("https://fonts.googleapis.com/css2?family=Reenie+Beanie:wght@400&display=swap");
    expect(options.adjustFontFallback).toBe(false);
    expect(options.fallback).toEqual(["Bradley Hand", "cursive"]);
  });

  it("preload the Latin files of the two faces every page opens with, not the pencil's", () => {
    expect(built("Fraunces").options).toMatchObject({ preload: true, subsets: ["latin"] });
    expect(built("Ysabeau_Office").options).toMatchObject({ preload: true, subsets: ["latin"] });
    expect(built("Reenie_Beanie").options.preload).toBe(false);
  });
});
