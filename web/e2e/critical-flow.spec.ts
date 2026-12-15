import { expect, test } from "./session";

import { EEM_BUILDING, EEM_NAME, photo, RUN, showMore } from "./flow";
import { USERS } from "./users";

// One hazard from report to closure: each step needs the one before, and each is done by
// the person whose job it is.
test.describe.configure({ mode: "serial" });

const description = `${RUN} Pano kapağı açık bırakılmış, iletkenler açıkta.`;
const title = `${RUN} Pano kapağı açık`;
let reportNo = "";

test.describe("an employee", () => {
  test.use({
    as: "employee",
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
    const sent = await page.getByText(/numarasıyla kaydedildi/).innerText();
    reportNo = sent.match(/BLD-\d{4}-\d{6}/)![0];
  });
});

test.describe("a specialist", () => {
  test.use({ as: "specialist" });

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

test.describe("the unit manager", () => {
  test.use({ as: "manager" });

  test("assigns the new work order to a technician", async ({ page }) => {
    await page.goto("/birim/isler");
    const card = page.getByRole("article", { name: title });
    await showMore(page, card);
    await card.getByRole("button", { name: "Ata" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: new RegExp(USERS.technician.name) }).check();
    await dialog.getByRole("button", { name: "Ata", exact: true }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("radio", { name: "Atandı" }).click();
    await showMore(page, card);
    await expect(card).toContainText(`Sorumlu: ${USERS.technician.name}`);
  });
});

test.describe("the technician", () => {
  test.use({ as: "technician" });

  test("starts the job and resolves it with a photo of the repair", async ({ page }) => {
    await page.goto("/gorevlerim");
    const task = page.getByRole("link", { name: title });
    await showMore(page, task);
    await task.click();

    await page.getByRole("button", { name: "İşe başla" }).click();
    const done = page.getByRole("button", { name: "İşi tamamla" });
    // Nothing to show for the repair yet: the job cannot be finished.
    await done.click();
    await expect(page.getByText("En az bir onarım fotoğrafı ekleyin.")).toBeVisible();

    await page.locator("input[type=file][multiple]").setInputFiles(await photo(page, "onarim"));
    await expect(page.getByLabel("Yüklendi")).toBeVisible();
    await page.getByLabel("Yapılan iş").fill("Pano kapağı kilitlendi, iletkenler kapatıldı.");
    await done.click();
    await expect(
      page.getByText("İş tamamlandı. İSG uzmanının doğrulaması bekleniyor."),
    ).toBeVisible();
  });
});

test.describe("the specialist again", () => {
  test.use({ as: "specialist" });

  test("checks the repair, closes the work order and prints its closure form", async ({ page }) => {
    await page.goto("/isg/dogrulama");
    const job = page.getByRole("link", { name: new RegExp(title) });
    await showMore(page, job);
    await job.click();

    await expect(page.getByText("Önce: bildirilen durum")).toBeVisible();
    await expect(page.getByText("Sonra: onarım sonrası")).toBeVisible();
    await page.getByRole("button", { name: "Doğrula ve kapat" }).click();
    await expect(page.getByText(/Bu iş sonuçlandı/)).toBeVisible();

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Kapanış formu (PDF)" }).click();
    const file = await (await download).createReadStream();
    const head = await new Promise<string>((ok) => file.once("data", (b) => ok(String(b))));
    expect(head.startsWith("%PDF")).toBe(true);
  });
});

test.describe("the employee again", () => {
  test.use({ as: "employee" });

  test("sees the report closed and how it was fixed", async ({ page }) => {
    await page.goto("/bildirimlerim");
    const report = page.getByRole("link", { name: new RegExp(reportNo) });
    await showMore(page, report);
    await expect(report).toContainText("Giderildi");
    await report.click();
    await expect(page.getByText("Nasıl giderildi?")).toBeVisible();
    await expect(page.getByText("Pano kapağı kilitlendi, iletkenler kapatıldı.")).toBeVisible();
  });
});
