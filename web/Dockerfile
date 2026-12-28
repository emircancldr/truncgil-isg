# syntax=docker/dockerfile:1
# The web panel image. Build from the repository root, which holds the pnpm workspace:
#   docker build -f web/Dockerfile -t isg-web .

FROM node:24-alpine AS build
RUN corepack enable
WORKDIR /repo
# Package manifests first: the install layer stays cached until dependencies change.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# pnpm-workspace.yaml names the patch files; the install stops when one is missing.
COPY patches patches
COPY web/package.json web/
COPY packages/api-client/package.json packages/api-client/
RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile
COPY packages packages
COPY web web
# A self-contained server with only the files it needs (next.config.ts reads NEXT_OUTPUT).
ENV NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @isg/web build

FROM node:24-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /repo/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/web/.next/static ./web/.next/static
COPY --from=build --chown=node:node /repo/web/public ./web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=6 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/giris || exit 1
CMD ["node", "web/server.js"]
