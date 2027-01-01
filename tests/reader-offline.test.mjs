import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright-chromium";

test("save, reopen offline and remove an article", { skip: !process.env.READER_TEST_URL }, async () => {
  const browser = await chromium.launch({ channel: process.env.READER_BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage();
    await page.goto(`${process.env.READER_TEST_URL}/blog/20261105-writing-for-listeners/`);
    const title = await page.locator("h1").first().innerText();
    await page.getByRole("button", { name: "Save offline" }).click();
    const remove = page.getByRole("button", { name: "Remove offline copy" });
    await remove.waitFor();
    await page.context().setOffline(true);
    const response = await page.reload();
    assert.ok(response.fromServiceWorker());
    assert.equal(await page.locator("h1").first().innerText(), title);
    assert.ok(await page.locator("#post-content").isVisible());
    await remove.click();
    await page.getByRole("button", { name: "Save offline" }).waitFor();
    assert.equal(await page.evaluate(() => caches.has("di:offline:" + location.pathname)), false);
  } finally { await browser.close(); }
});
