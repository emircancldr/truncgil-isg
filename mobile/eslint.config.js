const { defineConfig, globalIgnores } = require("eslint/config");
const expo = require("eslint-config-expo/flat");

module.exports = defineConfig([
  ...expo,
  // File length rule (NFR-10): warn above 200 lines, never fail the build; tests are exempt.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    rules: { "max-lines": ["warn", { max: 200 }] },
  },
  globalIgnores([".expo/**", "dist/**", "ios/**", "android/**", "expo-env.d.ts"]),
]);
