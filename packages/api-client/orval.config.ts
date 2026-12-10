import { defineConfig } from "orval";

// Generated from the frozen contract (docs/api/openapi.yaml). Run `pnpm generate` from the
// repository root after the contract changes; the generated folder is committed.
const input = { target: "../../docs/api/openapi.yaml" };

export default defineConfig({
  api: {
    input,
    output: {
      mode: "tags-split",
      target: "src/generated/endpoints",
      schemas: "src/generated/model",
      client: "react-query",
      httpClient: "fetch",
      clean: true,
      override: {
        mutator: { path: "src/fetcher.ts", name: "apiFetch" },
        query: { signal: true },
      },
    },
  },
  zod: {
    input,
    output: {
      mode: "tags-split",
      target: "src/generated/zod",
      client: "zod",
      fileExtension: ".zod.ts",
      clean: true,
    },
  },
});
