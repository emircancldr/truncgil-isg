import { expect, type Locator, type Page } from "@playwright/test";

/** A point inside the Electrical Engineering building of the demo campus (demo-data.sql, EEM). */
export const EEM_BUILDING = { latitude: 37.0374, longitude: 37.31225 };
export const EEM_NAME = "Elektrik ve Elektronik Mühendisliği Binası";

/** Marks the records of one run, so a run finds its own among the demo data and earlier runs. */
export const RUN = `E2E-${Date.now().toString(36)}`;

/** A small JPEG drawn by the browser, so the repository needs no picture file. */
export async function photo(page: Page, label: string) {
  const base64 = await page.evaluate((text) => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "#475569";
    g.fillRect(0, 0, 640, 480);
    g.fillStyle = "#fbbf24";
    g.font = "bold 48px sans-serif";
    g.fillText(text, 40, 260);
    return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
  }, label);
  return { name: `${label}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(base64, "base64") };
}

/**
 * Pages through a list with a "Daha fazla" button until the item shows up: the demo data
 * holds many older records that may come first.
 */
export async function showMore(page: Page, item: Locator) {
  const more = page.getByRole("button", { name: "Daha fazla" });
  for (let i = 0; i < 20 && !(await item.isVisible()); i++) {
    await more.or(item).first().waitFor();
    if (await item.isVisible()) break;
    await more.click();
  }
  await expect(item).toBeVisible();
}
