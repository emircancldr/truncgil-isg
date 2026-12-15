import { expect, type Page } from "@playwright/test";

/** Fills the login form; the caller checks where it lands. */
export async function signIn(page: Page, login: string, password: string) {
  await page.getByLabel("Sicil no veya e-posta").fill(login);
  await page.getByLabel("Şifre", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
}

/** Signs in from the login page and waits for the home page. */
export async function signInHome(page: Page, login: string, password: string) {
  await page.goto("/giris");
  await signIn(page, login, password);
  await expect(page).toHaveURL("/");
}
