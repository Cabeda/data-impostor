import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-chromium";

const site = process.env.READER_TEST_URL;
test("bookmarks and reading progress survive a visit to the library", { skip: !site }, async () => {
  const browser = await chromium.launch({ channel: process.env.READER_BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(site + "/blog/20261105-writing-for-listeners/");
    await page.locator("[data-bookmark]").click();
    await page.evaluate(() => window.scrollTo(0, 1800));
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("di:library:v1"))[0].percent > 0);
    await page.goto(site);
    await page.locator("[data-bookmarks] summary").click();
    assert.equal(await page.locator("[data-bookmarks] a").count(), 1);
    await page.locator("[data-continue] a").first().click();
    await page.waitForFunction(() => document.getElementById("post-content") && scrollY > 1000);
    assert.equal(await page.locator("[data-bookmark]").getAttribute("aria-pressed"), "true");
    await page.locator("[data-bookmark]").click();
    await page.goto(site);
    await page.locator("[data-library]").waitFor();
    assert.equal(await page.locator("[data-bookmarks]").isVisible(), false);
    await page.getByText("Reading history", { exact: true }).click();
    await page.getByText("Clear history and progress on this device").click();
    assert.equal(await page.locator("[data-library]").isVisible(), false);
  } finally { await browser.close(); }
});
