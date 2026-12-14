import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // File length rule (NFR-10): warn above 200 lines, never fail the build; tests are exempt.
  // The API has the same rule in backend/config/checkstyle/checkstyle.xml.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}", "**/test-utils.tsx"],
    rules: { "max-lines": ["warn", { max: 200 }] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored Liquid Glass UI kit (MIT): copied verbatim from its registry, updated by
    // re-running the shadcn add command, never edited here.
    "src/components/liquid-glass/**",
    // Copied from node_modules (scripts/copy-maplibre-worker.mjs).
    "public/maplibre/**",
  ]),
]);

export default eslintConfig;
