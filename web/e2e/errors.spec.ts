import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./session";

/** The browser's calls for the work order list, through the web app's BFF. */
const WORK_ORDER_SEARCH = /\/api\/bff\/work-orders\?/;

test.describe("when the server fails", () => {
  test.use({ as: "technician" });

  test("a list says it did not load, and loads when tried again", async ({ page }) => {
    await page.route(WORK_ORDER_SEARCH, (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/problem+json",
        body: JSON.stringify({ status: 500, title: "Internal Server Error" }),
      }),
    );
    await page.goto("/gorevlerim");

    const alert = page.getByRole("alert").filter({ hasText: "Görevler yüklenemedi." });
    await expect(alert).toBeVisible();
    // Not "you have no tasks": the answer is unknown.
    await expect(page.getByText(/Üzerinizde açık görev yok/)).toHaveCount(0);
    await expect(page.getByText("Görev yok", { exact: true })).toHaveCount(0);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);

    await page.unroute(WORK_ORDER_SEARCH);
    await alert.getByRole("button", { name: "Tekrar dene" }).click();
    await expect(alert).toHaveCount(0);
    await expect(page.getByText(/\d+ görev|Görev yok/)).toBeVisible();
  });
});
