import { test as base } from "@playwright/test";

import { sessionFile, type Role } from "./users";

/**
 * Tests that act as a demo user: `test.use({ as: "employee" })`. The API takes each refresh
 * token once and ends the session when a used one comes back, so the session is written back
 * after every test; the next test then starts from the newest tokens, however long a run takes.
 */
export const test = base.extend<{ as: Role | undefined }>({
  as: [undefined, { option: true }],
  storageState: async ({ as, storageState }, provide) => {
    await provide(as ? sessionFile(as) : storageState);
  },
  context: async ({ as, context }, provide) => {
    await provide(context);
    if (as) await context.storageState({ path: sessionFile(as) });
  },
});

export { expect } from "@playwright/test";
