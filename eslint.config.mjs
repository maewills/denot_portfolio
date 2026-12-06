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
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
