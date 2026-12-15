import { expect, test } from "@playwright/test";

import { EEM_BUILDING, EEM_NAME, photo, RUN } from "./flow";
import { sessionFile } from "./users";

// One hazard from report to closure: each step needs the one before, and each is done by
// the person whose job it is.
test.describe.configure({ mode: "serial" });

const description = `${RUN} Pano kapağı açık bırakılmış, iletkenler açıkta.`;
const title = `${RUN} Pano kapağı açık`;
let reportNo = "";

test.describe("an employee", () => {
  test.use({
    storageState: sessionFile("employee"),
    geolocation: EEM_BUILDING,
    permissions: ["geolocation"],
  });

  test("reports a hazard with a photo, the building and a category", async ({ page }) => {
    await page.goto("/bildirimler/yeni");
    const next = page.getByRole("button", { name: "Devam" });

    await page.getByRole("radio", { name: /Arıza/ }).click();
    // A fault cannot be sent without a photo.
    await expect(page.getByText("Bu bildirim türü için en az bir fotoğraf gerekli.")).toBeVisible();
    await expect(next).toBeDisabled();
    await page.locator("input[type=file][multiple]").setInputFiles(await photo(page, "pano"));
    await expect(page.getByLabel("Yüklendi")).toBeVisible();
    await next.click();

    // The GPS fix falls inside a building, whose name the form finds by itself.
    await expect(page.getByText(`Alan: ${EEM_NAME}`)).toBeVisible();
    await next.click();

    await page.getByLabel("Açıklama").fill(description);
    await page
      .getByLabel("Kategori (isteğe bağlı)")
      .selectOption({ label: "Açıkta kablo ve pano" });
    await page.getByRole("combobox", { name: "Ekipman (isteğe bağlı)" }).fill("ana dağıtım");
    await page.getByRole("button", { name: /EEM binası ana dağıtım panosu/ }).click();
    await page.getByRole("button", { name: "Bildirimi gönder" }).click();

    await expect(page.getByRole("heading", { name: "Bildiriminiz alındı" })).toBeVisible();
    reportNo = (await page.getByText(/BLD-\d{4}-\d{6}/).innerText()).match(/BLD-\d{4}-\d{6}/)![0];
  });
});

test.describe("a specialist", () => {
  test.use({ storageState: sessionFile("specialist") });

  test("finds the report and turns it into a work order for the suggested unit", async ({
    page,
  }) => {
    await page.goto("/isg/degerlendirme");
    await page.getByLabel("Açıklamada ara").fill(RUN);
    await page.getByRole("link", { name: new RegExp(reportNo) }).click();

    await expect(page.getByRole("heading", { name: reportNo })).toBeVisible();
    await expect(page.getByText(description).first()).toBeVisible();
    await page.getByRole("button", { name: "İncelemeye al" }).click();

    // The category suggests the unit and the priority.
    await expect(page.getByLabel("Sorumlu birim").locator("option:checked")).toHaveText(
      "Elektrik Bakım",
    );
    await expect(page.getByRole("radio", { name: /P1/ })).toBeChecked();
    await page.getByLabel("İş emri başlığı").fill(title);

    // A critical job needs a measure that keeps people safe until the repair.
    await page.getByRole("button", { name: "İş emri aç" }).click();
    await expect(page.getByText("Kritik (P1) işte geçici önlemi yazmalısınız.")).toBeVisible();
    await page.getByLabel("Geçici önlem (P1 için zorunlu)").fill("Pano önü şeritle kapatıldı.");
    await page.getByRole("button", { name: "İş emri aç" }).click();

    await expect(page.getByRole("heading", { name: "İş emrine dönüştürüldü" })).toBeVisible();
    await expect(page.getByText(/IE-\d{4}-\d{6}/).first()).toBeVisible();
  });
});
