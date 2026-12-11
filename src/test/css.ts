/**
 * The project's stylesheets as a test reads them: parsed by PostCSS, so a
 * test compares declarations, not formatting. Reordering a rule's
 * declarations, breaking a selector list over lines or adding a comment
 * changes nothing here; changing what the CSS says does.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import postcss, { type AtRule, type Container, type Declaration, type Root, type Rule } from "postcss";

/** A rule's declarations, by property: the last one wins, as in a browser. */
export type Declarations = Record<string, string>;

const ROOT = path.resolve(__dirname, "../..");
const parsed = new Map<string, Root>();

/** A stylesheet of the project, by its path from the repository's root. */
export function stylesheet(file: string): Root {
  let root = parsed.get(file);
  if (!root) {
    root = postcss.parse(readFileSync(path.join(ROOT, file), "utf8"), { from: file });
    parsed.set(file, root);
  }
  return root;
}

/** CSS written out in a string (a component's inline sheet), parsed. */
export const css = (text: string): Root => postcss.parse(text);

/** A selector list, one item at a time, its white space made one space. */
const items = (selector: string): string[] => postcss.list.comma(selector).map((item) => item.replace(/\s+/g, " ").trim());
const sameList = (a: string, b: string) => items(a).join(", ") === items(b).join(", ");

/** The declarations of a rule, or of an at-rule's descriptors. */
export function declarationsOf(node: Container): Declarations {
  const out: Declarations = {};
  node.each((child) => {
    if (child.type === "decl") out[child.prop] = child.important ? `${child.value} !important` : child.value;
  });
  return out;
}

/** Whether `node` lies within an at-rule other than @layer, which conditions nothing. */
const conditioned = (node: Rule, scope: Container): boolean => {
  for (let at = node.parent as Container | undefined; at && at !== scope; at = at.parent as Container | undefined) {
    if (at.type === "atrule" && (at as AtRule).name !== "layer") return true;
  }
  return false;
};

/** Every style rule in `scope` not under a condition of its own (an @layer is not one). */
function ownRules(scope: Container): Rule[] {
  const found: Rule[] = [];
  scope.walkRules((node) => {
    if (node.parent?.type === "atrule" && (node.parent as AtRule).name === "keyframes") return;
    if (!conditioned(node, scope)) found.push(node);
  });
  return found;
}

/**
 * The declarations of the rule whose selector list is `selector` (item for
 * item, in order), directly in `scope`: the sheet, or one at-rule's body
 * (`media`). Rules repeated for the same list are merged. Throws if none.
 */
export function rule(scope: Container, selector: string): Declarations {
  const found = ownRules(scope).filter((node) => sameList(node.selector, selector));
  if (!found.length) throw new Error(`no rule for ${selector}`);
  return Object.assign({}, ...found.map(declarationsOf));
}

/**
 * A selector reduced to what it selects, so two ways of writing the same
 * thing compare equal: white space and combinators spaced one way, quotes
 * made double, the simple selectors of each compound in one order (the type
 * first, pseudo-elements last), and any `:is()` or `:where()` opened out into
 * the selectors it stands for. One selector in, every selector it means out.
 */
export function canonical(selector: string): string[] {
  const opened = openIs(selector.trim());
  return opened.map((one) =>
    topLevel(one.replace(/\s*([>+~])\s*/g, " $1 ").replace(/\s+/g, " ").trim(), (ch) => ch === " ")
      .map((part) => (/^[>+~]$/.test(part) ? part : compound(part)))
      .join(" "),
  );
}

/** `text` cut wherever `cut` says, but never inside brackets, parentheses or quotes. */
function topLevel(text: string, cut: (ch: string) => boolean): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (depth === 0 && cut(ch)) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/** The first top-level `:is(...)` or `:where(...)` in `selector`, opened out, and so on until none is left. */
function openIs(selector: string): string[] {
  let depth = 0;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    const opener = depth === 0 && /^:(is|where)\(/.exec(selector.slice(i));
    if (!opener) continue;
    const from = i + opener[0].length;
    let inner = 1;
    let to = from;
    for (; to < selector.length && inner > 0; to++) {
      if (selector[to] === "(") inner++;
      else if (selector[to] === ")") inner--;
    }
    const before = selector.slice(0, i);
    const after = selector.slice(to);
    return topLevel(selector.slice(from, to - 1), (c) => c === ",").flatMap((one) => openIs(before + one.trim() + after));
  }
  return [selector];
}

/** One compound selector, its simple selectors in one order and its attribute tests written one way. */
function compound(text: string): string {
  const simple = topLevel(text.replace(/([.#[:])/g, "\u0000$1").replace(/\u0000:\u0000:/g, "\u0000::"), (ch) => ch === "\u0000")
    .map((part) => part.replace(/\u0000/g, ""))
    .filter(Boolean);
  const attribute = (part: string) =>
    part.replace(/^\[\s*([^\s~|^$*=\]]+)\s*(?:([~|^$*]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*)?\]$/, (_, name: string, op?: string, dq?: string, sq?: string, bare?: string) =>
      op ? `[${name}${op}"${dq ?? sq ?? bare}"]` : `[${name}]`,
    );
  const rank = (part: string) => (/^[.#[:]/.test(part) ? (part.startsWith("::") ? 2 : 1) : 0);
  return simple
    .map((part) => (part.startsWith("[") ? attribute(part) : part))
    .sort((a, b) => rank(a) - rank(b) || (rank(a) === 1 ? Number(a > b) - Number(a < b) : 0))
    .join("");
}

/**
 * The declarations `selector` is given directly in `scope` (the sheet, or one
 * at-rule's body): every rule there that names it, alone or in a list or an
 * `:is()`, written whichever way (see canonical), merged in order, the last
 * winning. A rule changes shape or is grouped with others and this still
 * finds it; what it declares is what is compared. Throws if none names it.
 */
export function styleOf(scope: Container, selector: string): Declarations {
  const wanted = canonical(selector);
  const found = ownRules(scope).filter((node) => {
    const named = new Set(postcss.list.comma(node.selector).flatMap(canonical));
    return wanted.every((one) => named.has(one));
  });
  if (!found.length) throw new Error(`no rule for ${selector}`);
  return Object.assign({}, ...found.map(declarationsOf));
}

/** Every rule directly in `scope`, as its selector list and declarations. */
export function rules(scope: Container): { selector: string; declarations: Declarations }[] {
  return ownRules(scope).map((node) => ({ selector: items(node.selector).join(", "), declarations: declarationsOf(node) }));
}

/** The at-rules `@<name> <params>` in `scope` (params with their white space made one space). */
function atRules(scope: Container, name: string, params: string): AtRule[] {
  const want = params.replace(/\s+/g, " ").trim();
  const found: AtRule[] = [];
  scope.walkAtRules(name, (node) => {
    if (node.params.replace(/\s+/g, " ").trim() === want) found.push(node);
  });
  return found;
}

/** All of every `@media <condition>` block in `scope`, as one sheet. Throws if there is none. */
export function media(scope: Container, condition: string): Root {
  const blocks = atRules(scope, "media", condition);
  if (!blocks.length) throw new Error(`no @media ${condition}`);
  return postcss.root({ nodes: blocks.flatMap((block) => block.nodes?.map((node) => node.clone()) ?? []) });
}

/** All of every `@layer <name> { }` block in `scope`, as one sheet. Throws if there is none. */
export function layer(scope: Container, name: string): Root {
  const blocks = atRules(scope, "layer", name).filter((block) => block.nodes);
  if (!blocks.length) throw new Error(`no @layer ${name}`);
  return postcss.root({ nodes: blocks.flatMap((block) => block.nodes?.map((node) => node.clone()) ?? []) });
}

/**
 * What of `scope` lies outside every @layer: what beats every layered rule
 * (Tailwind's base and utilities among them), whatever its specificity.
 */
export function unlayered(scope: Container): Root {
  const copy = postcss.root({ nodes: scope.nodes?.map((node) => node.clone()) ?? [] });
  copy.walkAtRules("layer", (block) => {
    if (block.nodes) block.remove();
  });
  return copy;
}

/** `@keyframes <name>`: each step, as written ("to", "0%, 50%"), with its declarations. Throws if there is none. */
export function keyframes(scope: Container, name: string): { at: string; declarations: Declarations }[] {
  const [frames] = atRules(scope, "keyframes", name);
  if (!frames) throw new Error(`no @keyframes ${name}`);
  const steps: { at: string; declarations: Declarations }[] = [];
  frames.each((step) => {
    if (step.type === "rule") steps.push({ at: items(step.selector).join(", "), declarations: declarationsOf(step) });
  });
  return steps;
}

/** `@property <name>`'s descriptors. Throws if there is none. */
export function property(scope: Container, name: string): Declarations {
  const [found] = atRules(scope, "property", name);
  if (!found) throw new Error(`no @property ${name}`);
  return declarationsOf(found);
}

/** Every declaration in `scope` whose value uses `needle`, with the selector of the rule it is in. */
export function uses(scope: Container, needle: string): { selector: string; prop: string; value: string }[] {
  const found: { selector: string; prop: string; value: string }[] = [];
  scope.walkDecls((decl: Declaration) => {
    if (decl.value.includes(needle) && decl.parent?.type === "rule") found.push({ selector: items((decl.parent as Rule).selector).join(", "), prop: decl.prop, value: decl.value });
  });
  return found;
}

/** Every rule in `scope`, under a condition or not (but not a keyframe's step). */
export function allRules(scope: Container): { selector: string; declarations: Declarations }[] {
  const found: { selector: string; declarations: Declarations }[] = [];
  scope.walkRules((node) => {
    if (node.parent?.type === "atrule" && (node.parent as AtRule).name === "keyframes") return;
    found.push({ selector: items(node.selector).join(", "), declarations: declarationsOf(node) });
  });
  return found;
}

/** Every value `prop` is given anywhere in `scope` (a token in @theme, say). */
export function declared(scope: Container, prop: string): string[] {
  const found: string[] = [];
  scope.walkDecls(prop, (decl) => void found.push(decl.value));
  return found;
}

/** What follows, in the sheet, the comment that begins `heading` (a section of it), as a sheet of its own. Throws if there is none. */
export function section(root: Root, heading: string): Root {
  const at = root.nodes.findIndex((node) => node.type === "comment" && node.text.startsWith(heading));
  if (at < 0) throw new Error(`no section ${heading}`);
  return postcss.root({ nodes: root.nodes.slice(at + 1).map((node) => node.clone()) });
}
