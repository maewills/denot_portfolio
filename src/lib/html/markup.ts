/**
 * Markup the site writes into the page as it is, unescaped: a drawing, a
 * highlighted code block, an equation, a script or style of its own. A plain
 * string cannot be one, so nothing a visitor or Notion wrote reaches the page
 * unescaped by mistake: `Markup` comes only from a maker below or from code
 * that builds it from its own values and escapes whatever else goes in, and
 * only `<Markup>` (src/components/Markup.tsx) writes it out. Lint holds every
 * other component to React's escaping (eslint.config.mjs).
 */
declare const MADE: unique symbol;

/** Markup made by the site, safe to write as it is. */
export type Markup = string & { readonly [MADE]: true };

/**
 * Marks markup as the site's own. Only for code that builds it from its own
 * values (a drawing's shapes, a script's text) or from a library that
 * escapes what it is given (Shiki, KaTeX); say which, where it is called.
 */
export const madeHere = (html: string): Markup => html as Markup;

/**
 * Data as the text of a `<script type="application/ld+json">`: `<` is
 * escaped, so no string in it (a note's title) can close the script early.
 */
export const scriptJson = (data: unknown): Markup => madeHere(JSON.stringify(data).replace(/</g, "\\u003c"));
