import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * ESLint's own `semi` knows nothing of TypeScript's types, so this says the
 * same for them: a type alias ends with a semicolon, and so does each member
 * of a type written over several lines. On one line (`{ id: string; at: number }`)
 * the members between are parted by semicolons and the last needs none.
 * (@stylistic's semi and member-delimiter-style say this too; this keeps the
 * repository to the packages it already has.)
 */
const typeSemicolons = {
  meta: {
    type: "layout",
    fixable: "code",
    messages: {
      alias: "End the type with a semicolon.",
      member: "End the member with a semicolon.",
    },
  },
  create(context) {
    const source = context.sourceCode;
    function members(list, container) {
      const oneLine = container.loc.start.line === container.loc.end.line;
      list.forEach((member, i) => {
        const last = source.getLastToken(member);
        if (last.value === ";" || (oneLine && i === list.length - 1)) return;
        context.report({
          node: member,
          messageId: "member",
          fix: (fixer) => (last.value === "," ? fixer.replaceText(last, ";") : fixer.insertTextAfter(member, ";")),
        });
      });
    }
    return {
      TSTypeAliasDeclaration(node) {
        if (source.getLastToken(node).value !== ";") context.report({ node, messageId: "alias", fix: (fixer) => fixer.insertTextAfter(node, ";") });
      },
      TSTypeLiteral: (node) => members(node.members, node),
      TSInterfaceBody: (node) => members(node.body, node),
    };
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // One style: every statement ends with a semicolon, types included, and a
  // string is in double quotes, as in most of the code. (ESLint's own rules,
  // kept in v9; their maintained home is @stylistic.)
  {
    files: ["**/*.{ts,tsx,mts,mjs,js}"],
    plugins: { local: { rules: { "type-semicolons": typeSemicolons } } },
    rules: {
      semi: ["error", "always"],
      quotes: ["error", "double", { avoidEscape: true, allowTemplateLiterals: true }],
      "local/type-semicolons": "error",
    },
  },
  // A component's props, and the shapes beside it, are a type literal: inline
  // in the signature when short, a `type` alias when long. Never an interface,
  // so props are written one way.
  {
    files: ["src/components/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    rules: { "@typescript-eslint/consistent-type-definitions": ["error", "type"] },
  },
  // The site writes to the log only through logFor (src/lib/log/log.ts), so
  // every line says where it comes from.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/log/log.ts", "src/**/*.test.{ts,tsx}", "src/lib/field-notes/style-sample.ts"],
    rules: { "no-console": "error" },
  },
  // Markup goes into a page unescaped only through <Markup> (src/lib/html/markup.ts):
  // everywhere else React escapes it.
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/components/Markup.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "Write unescaped markup with <Markup html={...}> (src/components/Markup.tsx), whose html must be Markup.",
        },
      ],
    },
  },
  // The end-to-end specs wait on what the page does, never on the wall clock
  // (e2e/support/settle.ts): a fixed sleep races a slow machine.
  {
    files: ["e2e/**/*.ts", "e2e/**/*.mts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message: "Wait on a signal (e2e/support/settle.ts: frames, runPast, animationsDone, scrollRest, flushed), not a fixed time.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // agents' scratch checkouts of this repository
    ".claude/**",
  ]),
]);

export default eslintConfig;
