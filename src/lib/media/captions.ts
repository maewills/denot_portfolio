/**
 * Captions for a film uploaded to a page in Notion (WCAG 1.2.2). A browser's
 * own player shows captions from a WebVTT file (`.vtt`); Notion has no place
 * for one on a video block, so the file is put on the page as a file, straight
 * after the film, and the film carries it (NotionBlocks.tsx). Its name says its
 * language: `talk.en.vtt`, `talk.fr.vtt`, `talk.pt-BR.vtt`; English when it
 * names none. docs/accessibility.md, "Films and sounds".
 */

/** Whether a file is captions: its name ends `.vtt`. */
export const isCaptionFile = (name: string | null | undefined): boolean => /\.vtt$/i.test(name?.trim() ?? "");

const known = (code: string): boolean => {
  try {
    return Boolean(new Intl.DisplayNames(["en"], { type: "language", fallback: "none" }).of(code));
  } catch {
    return false;
  }
};

/**
 * The language a caption file's name ends with, as a language tag: `talk.fr.vtt`
 * is "fr", `talk.pt-br.vtt` "pt-BR". A name without one, or with a word there
 * that is no language (`the.end.vtt`), is English, the site's own.
 */
export function captionLanguage(name: string): string {
  const tag = /\.([a-z]{2,3}(?:[-_][a-z0-9]{2,8})*)\.vtt$/i.exec(name.trim())?.[1]?.replace(/_/g, "-");
  if (!tag) return "en";
  try {
    const [canonical] = Intl.getCanonicalLocales(tag);
    return canonical && known(canonical) ? canonical : "en";
  } catch {
    return "en";
  }
}

/** A language's name in English, as the player's captions menu lists it: "French", "Brazilian Portuguese". */
export function languageName(tag: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(tag) ?? tag;
  } catch {
    return tag;
  }
}

/** Types a file host gives a file it knows nothing about. */
const SAYS_NOTHING = /^(application\/octet-stream|binary\/octet-stream|text\/plain|application\/x-subrip)$/i;

/**
 * The type a caption file is sent as. A host that does not know `.vtt` (as a
 * file store may not) calls it a download or plain text, and a browser told
 * not to guess (`X-Content-Type-Options: nosniff`, as the media route sends)
 * then refuses it as captions. A `.vtt` file the host said nothing useful
 * about is WebVTT; any other file, and any type the host did say, is left as
 * it is.
 */
export function captionType(type: string, name: string): string {
  return isCaptionFile(name) && SAYS_NOTHING.test(type) ? "text/vtt" : type;
}
