import { expect, test } from "@playwright/test";

import { signIn } from "./sign-in";
import { demoPassword, sessionFile, USERS } from "./users";

test.describe("signing in", () => {
  test("refuses a wrong login without telling which part was wrong", async ({ page }) => {
    await page.goto("/giris");
    // A login that does not exist, so repeated runs never lock a demo account.
    await signIn(page, "e2e-olmayan-kullanici", "Yanlis-Sifre-2026");
    await expect(
      page.getByRole("alert").filter({ hasText: "Sicil no, e-posta veya şifre hatalı." }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/giris/);
  });

  // One login for both checks: the API allows 10 a minute from one address.
  test("returns to the page that was asked for, then signs out", async ({ page }) => {
    await page.goto("/bildirimlerim");
    await expect(page).toHaveURL(/\/giris\?next=%2Fbildirimlerim/);
    await signIn(page, USERS.employee.login, demoPassword());
    await expect(page).toHaveURL("/bildirimlerim");

    // Its own session: signing out ends it, and the saved ones must stay valid.
    await page.getByRole("button", { name: /Kullanıcı menüsü/ }).click();
    await page.getByRole("menuitem", { name: "Çıkış yap" }).click();
    await expect(page).toHaveURL("/giris");
    await page.goto("/");
    await expect(page).toHaveURL(/\/giris/);
  });
});

test.describe("an employee", () => {
  test.use({ storageState: sessionFile("employee") });

  test("sees only the employee's menu and cannot open the specialist's screens", async ({
    page,
  }) => {
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Ana menü" });
    await expect(menu.getByRole("link", { name: "Yeni bildirim" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Değerlendirme" })).toHaveCount(0);
    await expect(menu.getByRole("link", { name: "Kullanıcılar" })).toHaveCount(0);

    // The page is replaced in place; the address stays what was asked for.
    await page.goto("/isg/degerlendirme");
    await expect(page.getByRole("heading", { name: "Bu ekrana erişiminiz yok" })).toBeVisible();
  });
});

test.describe("a specialist", () => {
  test.use({ storageState: sessionFile("specialist") });

  test("sees the review and verification screens in the menu", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Ana menü" });
    await expect(menu.getByRole("link", { name: "Değerlendirme" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Doğrulama" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Kullanıcı menüsü/ })).toContainText(
      USERS.specialist.name,
    );
  });
});
