import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // One style: every statement ends with a semicolon, as in most of the code.
  // (ESLint's own rule, kept in v9; its maintained home is @stylistic.)
  {
    files: ["**/*.{ts,tsx,mts,mjs,js}"],
    rules: { semi: ["error", "always"] },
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
