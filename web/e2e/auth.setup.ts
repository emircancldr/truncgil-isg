import { existsSync, readFileSync } from "node:fs";

import { test as setup, type BrowserContext, type Page } from "@playwright/test";

import { signInHome } from "./sign-in";
import { demoPassword, sessionFile, USERS, type Role } from "./users";

// The API allows 10 logins a minute from one address, so each user signs in once and the
// scenarios reuse the saved session. A session left by an earlier run is kept while it works.
for (const role of Object.keys(USERS) as Role[]) {
  setup(`sign in as ${role}`, async ({ page, context }) => {
    const file = sessionFile(role);
    if (!(await stillSignedIn(page, context, file))) {
      await context.clearCookies();
      await signInHome(page, USERS[role].login, demoPassword());
    }
    await context.storageState({ path: file });
  });
}

async function stillSignedIn(page: Page, context: BrowserContext, file: string) {
  if (!existsSync(file)) return false;
  await context.addCookies(JSON.parse(readFileSync(file, "utf8")).cookies);
  await page.goto("/");
  return new URL(page.url()).pathname === "/";
}
