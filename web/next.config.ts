import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Camera, location and microphone are used by the report form (day 12) on this origin only.
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(self)" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The shared API client is TypeScript source in the workspace.
  transpilePackages: ["@isg/api-client"],
  poweredByHeader: false,
  // The Docker image (web/Dockerfile) sets NEXT_OUTPUT=standalone: a server.js with only the
  // files it needs. `next start` and `next dev` keep the usual output.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // `pnpm dev` behind the local HTTPS proxy (infra/caddy) is reached by the computer's network
  // address; list it in DEV_ORIGINS (comma separated hostnames, e.g. 192.168.1.20).
  allowedDevOrigins: (process.env.DEV_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // The browser must always fetch the newest worker; it decides what else is cached.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
