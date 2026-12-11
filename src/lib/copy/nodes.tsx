/**
 * Words with something drawn inside them: a slot's `{name}` blanks filled with
 * elements, not text. Privacy's "cookie {cookie}, kept for up to 1 year" keeps
 * the cookie's name as code, and "at any time: {button}." keeps the button
 * that reopens the cookie banner, while the sentence around them is the
 * slot's, edited in Notion. A blank the code doesn't fill is left as written.
 *
 * Each piece of the sentence is a text node of its own, as JSX makes them
 * (`Kept for {months} months`), so the browser lays it out as it would the
 * same sentence written in JSX. `spaceApart` names the blanks whose space
 * before them is a node of its own too (JSX's `{" "}`).
 */
import { Fragment, type ReactNode } from "react";

export function fillNodes(text: string, parts: Record<string, ReactNode>, { spaceApart = [] }: { spaceApart?: string[] } = {}): ReactNode {
  const pieces = text.split(/\{(\w+)\}/);
  const out: ReactNode[] = [];
  pieces.forEach((piece, i) => {
    if (i % 2 === 1) {
      out.push(piece in parts ? <Fragment key={i}>{parts[piece]}</Fragment> : `{${piece}}`);
      return;
    }
    const next = pieces[i + 1];
    if (next !== undefined && spaceApart.includes(next) && piece.endsWith(" ")) out.push(piece.slice(0, -1), " ");
    else out.push(piece);
  });
  return out;
}
