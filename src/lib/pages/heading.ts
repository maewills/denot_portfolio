/**
 * How a row's page body names its parts. A Work row's body (./work-body.ts)
 * and a Page row's (./page-body.ts) both know a heading by its words, written
 * however she likes, so each reader matches on this one key of them.
 */

/** A heading's words, to match by: no case, plain apostrophes, no closing colon. */
export const headingKey = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .trim()
    .replace(/[:.]\s*$/, "")
    .toLocaleLowerCase("en-GB");
