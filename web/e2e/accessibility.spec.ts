import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./session";
import type { Role } from "./users";

/** WCAG 2.2 level AA, the level public bodies in Türkiye and the EU are held to. */
const WCAG_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Each role's main pages: where its people spend their day. */
const PAGES: Record<Role, string[]> = {
  employee: ["/", "/bildirimler/yeni", "/bildirimlerim", "/bildirim-merkezi"],
  specialist: ["/isg/degerlendirme", "/isg/dogrulama", "/dashboard", "/harita"],
  manager: ["/birim/isler"],
  technician: ["/gorevlerim"],
};

/** Every rule axe finds broken, with the elements it found, so a failure says what to fix. */
async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze();
  return violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
}

/** Whether the page scrolls sideways, which on a phone means something sticks out. */
const scrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test.describe("accessibility", () => {
  test("the sign-in page", async ({ page }) => {
    await page.goto("/giris");
    await expect(page.getByRole("button", { name: "Giriş yap" })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });

  for (const [role, paths] of Object.entries(PAGES) as [Role, string[]][]) {
    test.describe(role, () => {
      test.use({ as: role });

      for (const path of paths) {
        // One visit, two looks: a computer in the light theme, then a phone in the dark one.
        test(path, async ({ page }) => {
          await page.goto(path);
          await expect(page.locator("main h1")).toBeVisible();
          // Loading placeholders pulse; the scan waits until the data has replaced them.
          await expect(page.locator(".animate-pulse")).toHaveCount(0);
          expect(await violations(page), "light theme, computer").toEqual([]);

          await page.emulateMedia({ colorScheme: "dark" });
          // The theme follows the system once the page has heard about the change.
          await expect(page.locator("html")).toHaveClass(/\bdark\b/);
          await page.setViewportSize({ width: 390, height: 844 });
          expect(await violations(page), "dark theme, phone").toEqual([]);
          expect(await scrollsSideways(page), "scrolls sideways on a phone").toBe(false);
        });
      }
    });
  }

  test.describe("keyboard", () => {
    test.use({ as: "specialist" });

    test("the first Tab offers a way past the menu", async ({ page }) => {
      await page.goto("/isg/degerlendirme");
      await expect(page.locator("main h1")).toBeVisible();
      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: "Ana içeriğe geç" });
      await expect(skip).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("main")).toBeFocused();
    });

    test("the phone menu keeps focus inside and gives it back", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/");
      const opener = page.getByRole("button", { name: "Menüyü aç" });
      await opener.focus();
      await page.keyboard.press("Enter");
      const menu = page.getByRole("dialog", { name: "Ana menü" });
      await expect(menu.getByRole("link").first()).toBeFocused();

      // More presses than the menu has stops: focus must go round, never to the page behind.
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press("Tab");
      }
      expect(await menu.evaluate((el) => el.contains(document.activeElement))).toBe(true);

      await page.keyboard.press("Escape");
      await expect(opener).toBeFocused();
    });
  });
});
