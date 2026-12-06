/**
 * A Notion code block: the language at the top, a copy button, and the code,
 * highlighted on the server (src/lib/field-notes/highlight.ts) so the colours
 * arrive as inline styles and no script or stylesheet reaches the reader.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, components/notion/code.tsx).
 */
import type React from "react";

import { highlight } from "@/lib/field-notes/highlight";
import type { Markup as Made } from "@/lib/html/markup";
import { Markup } from "@/components/Markup";
import { CopyButton } from "./CopyButton";

type CodeProps = {
  code: string;
  language: string;
  caption?: React.ReactNode;
  labels: { copy: string; copied: string; failed: string };
};

/** Highlighted on the server, then drawn by CodeFigure. */
export async function CodeBlock(props: CodeProps) {
  return <CodeFigure {...props} html={await highlight(props.code, props.language)} />;
}

/**
 * The code block's markup, highlighted when `html` is given and plain when it
 * is not. Kept apart from the highlighting so it renders anywhere a promise
 * cannot (tests).
 */
export function CodeFigure({ code, language, caption, labels, html }: CodeProps & { html: Made | null }) {
  const name = language && language !== "plain text" ? language : "";
  return (
    <figure className="n-code fn-code">
      <div className="n-code-bar">
        <span className="n-code-lang">{name}</span>
        <CopyButton text={code} label={labels.copy} copied={labels.copied} failed={labels.failed} />
      </div>
      {html ? (
        <Markup as="div" className="n-code-body" html={html} />
      ) : (
        <pre className="n-code-body">
          <code>{code}</code>
        </pre>
      )}
      {caption ? <figcaption className="n-caption">{caption}</figcaption> : null}
    </figure>
  );
}
