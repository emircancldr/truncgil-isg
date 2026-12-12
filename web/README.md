# Trunçgil İSG · Web

Next.js 16 (App Router, Cache Components) web panel and PWA. Liquid Glass UI on shadcn/ui
(UI SDK base), Tailwind CSS v4, next-intl (Turkish), TanStack Query with the shared
`@isg/api-client`.

```bash
cp .env.example .env.local     # API_ORIGIN: where the Spring API runs
pnpm install                    # from the repository root
pnpm dev                        # http://localhost:3000
```

| Command                           | What it does                                |
| --------------------------------- | ------------------------------------------- |
| `pnpm dev`                        | Development server                          |
| `pnpm build` / `pnpm start`       | Production build and server                 |
| `pnpm lint` · `pnpm format:check` | ESLint and Prettier                         |
| `pnpm typecheck`                  | Route types (`next typegen`) and TypeScript |
| `pnpm test`                       | Vitest unit tests                           |

## Structure

| Path                              | Content                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| `src/proxy.ts`                    | Runs before every page: token refresh, login and password redirects, route permissions |
| `src/app/(auth)`                  | Login, first-login password change, KVKK notice                                        |
| `src/app/(app)`                   | Signed-in shell; `(isg)`, `(unit)`, `(analytics)`, `(admin)` group screens by role     |
| `src/app/api/auth/*`              | BFF login, logout and password change: tokens go into httpOnly cookies                 |
| `src/app/api/bff/[...path]`       | BFF proxy to `/api/v1/*` with the access token from the cookie                         |
| `src/features/<feature>`          | Components, hooks and logic of one feature                                             |
| `src/features/navigation/menu.ts` | Every screen and the permissions that open it (sidebar and proxy)                      |
| `src/components/brand`            | Animated carnation logo and the moving brand backdrop                                  |
| `src/components/liquid-glass`     | Liquid Glass UI kit (MIT), vendored: do not edit, re-add with shadcn                   |
| `messages/tr.json`                | Turkish texts                                                                          |

## Offline reports

Every report is written to IndexedDB first (`features/report/queue`) and then sent with its own
`Idempotency-Key`; without a connection it stays there and goes out when the app opens, the
browser comes back online or the tab becomes visible. Uploaded files keep their attachment id, so
they are not uploaded twice. The service worker keeps the report form and the list for offline
use; sign-out clears those pages.

## OHS screens

`/isg/degerlendirme` lists reports waiting for triage, longest waiting first, with filters kept
in the URL; a report opens its review screen with the photos, map and timeline, and the triage
forms (reject, link to an open work order, convert with suggested unit, priority and due dates).
`/isg/dogrulama` lists finished repairs; each shows the reported and the repaired state side by
side to close, send back or cancel the work order. Every command sends the record's ETag in
`If-Match`; a 409 reloads the record and asks the user to look again
(`features/isg/use-command.ts`).

## Unit screens

`/birim/isler` shows a unit manager how much active work each member carries and the unit's work
by state. Work that is not started yet can be assigned, handed to another member or returned to
OHS with a reason; the dialogs read the work order first for the version they send in `If-Match`.
GlassDialog needs `allowDialogs()` from `features/isg/test-utils.tsx` to open under jsdom.

`/gorevlerim` lists the work assigned to the signed-in person; `/gorevlerim/[id]` shows the
reported photos and place (never the reporter) and the next step: start, hold with a reason,
resume, or resolve with a note and 1–5 photos uploaded with purpose `EVIDENCE`. Only the
assignee starts and resolves; the unit manager can hold and resume.

## History and comments

`features/activity/timeline.tsx` shows a report's or a work order's history with its comments
in place and a box to add one; anyone who can see the record can comment. It is on the OHS
review and verification screens, the task screen and the reporter's own report.

## Notifications

The signed-in shell keeps one `EventSource` on `/api/bff/me/notifications/stream`
(`features/notifications/use-notification-stream.ts`). `ready` reloads the badge; each
`notification` reloads the record it is about (so open lists and screens follow) and shows a
toast that opens it. A refused stream is retried with a growing wait. `/bildirim-merkezi` lists
all notifications with an unread filter; opening one marks it read, and all can be marked read.

## Session (BFF)

The browser never sees a token. `/api/auth/login` signs in at the API and stores the access and
refresh tokens in httpOnly, SameSite=Lax cookies (Secure in production). Pages and
`/api/bff/*` calls refresh an expired access token through one shared refresh per token
(`features/auth/server/refresh.ts`), because the API ends the session when a refresh token is
used twice. State-changing requests from other sites are refused (`Sec-Fetch-Site` / `Origin`).
With several web servers, use sticky sessions so a user's parallel requests share that refresh.
