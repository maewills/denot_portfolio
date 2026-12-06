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
