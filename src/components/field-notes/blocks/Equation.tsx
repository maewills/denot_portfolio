import katex from "katex";
import { madeHere, type Markup as Made } from "@/lib/html/markup";
import { Markup } from "@/components/Markup";

/**
 * An equation, rendered on the server to MathML, which every current browser
 * draws itself: no script, no stylesheet and no font to download. A malformed
 * expression is shown as its source rather than breaking the page.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, components/notion/equation.tsx).
 */
function mathml(expression: string, displayMode: boolean): Made {
  // KaTeX escapes the expression it is given
  return madeHere(katex.renderToString(expression, { output: "mathml", throwOnError: false, displayMode, strict: "ignore" }));
}

export function InlineEquation({ expression }: { expression: string }) {
  return <Markup as="span" className="n-equation-inline" html={mathml(expression, false)} />;
}

export function BlockEquation({ expression }: { expression: string }) {
  return <Markup as="div" className="n-equation" html={mathml(expression, true)} />;
}
