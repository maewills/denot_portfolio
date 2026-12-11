import { describe, expect, it } from "vitest";

import { captionLanguage, captionType, isCaptionFile, languageName } from "./captions";

describe("captions for an uploaded film", () => {
  it("knows a caption file by its .vtt ending, whatever its case", () => {
    expect(isCaptionFile("talk.en.vtt")).toBe(true);
    expect(isCaptionFile("TALK.VTT ")).toBe(true);
    expect(isCaptionFile("talk.srt")).toBe(false);
    expect(isCaptionFile("vtt-notes.pdf")).toBe(false);
    expect(isCaptionFile(null)).toBe(false);
    expect(isCaptionFile(undefined)).toBe(false);
  });

  it("reads the language from the end of the name, as a language tag", () => {
    expect(captionLanguage("talk.fr.vtt")).toBe("fr");
    expect(captionLanguage("talk.pt-br.vtt")).toBe("pt-BR");
    expect(captionLanguage("talk.PT_BR.vtt")).toBe("pt-BR");
    expect(captionLanguage("talk.cy.vtt")).toBe("cy");
  });

  it("is English, the site's own, when the name says no language", () => {
    expect(captionLanguage("talk.vtt")).toBe("en");
    // a word where the language would be, that is none
    expect(captionLanguage("the.end.vtt")).toBe("en");
    expect(captionLanguage("my.notes.vtt")).toBe("en");
  });

  it("names a language in English, for the player's menu", () => {
    expect(languageName("en")).toBe("English");
    expect(languageName("fr")).toBe("French");
    expect(languageName("cy")).toBe("Welsh");
    expect(languageName("pt-BR")).toBe("Brazilian Portuguese");
  });

  it("sends a .vtt file the host said nothing about as WebVTT, and leaves every other type alone", () => {
    expect(captionType("application/octet-stream", "talk.en.vtt")).toBe("text/vtt");
    expect(captionType("binary/octet-stream", "talk.vtt")).toBe("text/vtt");
    expect(captionType("text/plain", "talk.vtt")).toBe("text/vtt");
    expect(captionType("text/vtt", "talk.vtt")).toBe("text/vtt");
    // a type the host did give stands
    expect(captionType("image/jpeg", "talk.vtt")).toBe("image/jpeg");
    // and a file that is not captions is not made into them
    expect(captionType("application/octet-stream", "talk.mp4")).toBe("application/octet-stream");
    expect(captionType("text/plain", "notes.txt")).toBe("text/plain");
  });
});
