import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-chromium";

const site = process.env.READER_TEST_URL;
test("mobile navigation and notebook filters fit the viewport", { skip: !site }, async () => {
  const browser = await chromium.launch({ channel: process.env.READER_BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ isMobile: true, hasTouch: true, colorScheme: "dark" });
    const panel = page.locator("#navPanel");
    const toggle = page.locator("#menuToggle");
    const checkWidth = async width => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await page.evaluate(() => innerWidth), width);
    };

    for (const width of [320, 393, 768, 961, 1280]) {
      await page.setViewportSize({ width, height: 852 });
      await page.goto(site + "/blog/");
      await checkWidth(width);
      assert.equal(await panel.isVisible(), false);
      await page.locator("#discovery-more").click();
      await page.locator(".advanced summary").click();
      await checkWidth(width);
      if (width > 960) {
        assert.equal(await page.locator(".internal-links").isVisible(), true);
        continue;
      }
      await toggle.tap();
      assert.equal(await panel.isVisible(), true);
      await checkWidth(width);
      await page.keyboard.press("Escape");
      assert.equal(await panel.isVisible(), false);
      await toggle.tap();
      await page.setViewportSize({ width: 1024, height: 600 });
      await panel.waitFor({ state: "hidden" });
      await checkWidth(1024);
    }

    await page.setViewportSize({ width: 667, height: 320 });
    await toggle.tap();
    await panel.getByRole("link", { name: "About", exact: true }).tap();
    await page.waitForURL(/\/about\/?$/);
    await toggle.tap();
    await page.locator("#panelClose").tap();
    assert.equal(await panel.isVisible(), false);
  } finally { await browser.close(); }
});
