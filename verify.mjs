import { chromium } from "@playwright/test";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4197, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 850 },
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:4197");
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).click();
  async function ready() {
    await page.waitForTimeout(140);
    await page.waitForFunction(
      () => !document.querySelector("header .primary").disabled,
    );
  }
  await ready();
  await page.screenshot({ path: "test-results/preview.png" });
  for (const width of [1440, 1280, 1100, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(150);
    console.log(
      width,
      await page.evaluate(() =>
        ["header", "nav", ".tools", "aside", ".zone"].map((s) => {
          const el = document.querySelector(s);
          return el.scrollWidth - el.clientWidth;
        }),
      ),
    );
  }
  await click("Slider perbandingan");
  await click("Tunggal");
  await click("Berdampingan");
  await click("Ganti tema");
  await page
    .locator("header input[type=file]")
    .setInputFiles("test-results/preview.png");
  await page.waitForFunction(() =>
    document.querySelector(".crumb").textContent.includes("preview.png"),
  );
  await ready();
  await click("Gunakan Hasil sebagai Input");
  await ready();
  await click("Reset");
  await ready();
  for (const i of ["1", "2", "0"]) {
    await page.locator("header select").selectOption(i);
    await ready();
  }
  const down = page.waitForEvent("download");
  await click("Unduh PNG");
  assert.equal((await down).suggestedFilename(), "PCD-gray.png");
  for (let i = 0; i < 6; i++) {
    const group = page.locator("nav .group").nth(i);
    if (i) await group.locator("button").first().click();
    for (const item of await group.locator(".child").all()) {
      await item.click();
      await ready();
      const title = await item.innerText();
      console.log(title, await page.locator("footer").innerText());
      if (title === "Ambang global") {
        await click("Hitung ambang Otsu otomatis");
        await ready();
      }
      if (title === "Filter Wiener") {
        for (let d of ["1", "2"]) {
          await page.locator("aside select").first().selectOption(d);
          await ready();
        }
        await click("Bandingkan semua metode restorasi");
        await ready();
        console.log(await page.locator("table").innerText());
      }
      if (title === "DCT & kuantisasi") {
        const t = await page.locator("table").innerText();
        console.log(t);
        assert.ok(t.includes("∞"));
      }
    }
  }
} finally {
  await browser?.close();
  server.httpServer.close();
}
