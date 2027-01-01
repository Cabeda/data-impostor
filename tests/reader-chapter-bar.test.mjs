import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-chromium';

test('reader hides controls on scroll and keeps copy and arrow keys available', { skip: !process.env.READER_TEST_URL }, async () => {
  const browser = await chromium.launch({ channel: process.env.READER_BROWSER_CHANNEL || undefined });
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage();
      await page.setViewportSize({ width, height: 844 });
      for (const slug of ['20221124-duckdb_transports', '20261105-writing-for-listeners']) {
        await page.goto(`${process.env.READER_TEST_URL}/blog/${slug}/`);
        await page.evaluate(() => window.scrollTo(0, 1400));
        await page.waitForTimeout(300);
        const header = page.locator('[data-reader-header]');
        assert.ok((await header.boundingBox()).y < -40);
        await page.evaluate(() => window.scrollBy(0, -100));
        await page.waitForTimeout(300);
        assert.equal((await header.boundingBox()).y, 0);
        const url = page.url();
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Control+c');
        assert.equal(await page.locator('[data-contents-sheet]').isVisible(), false);
        await page.locator('[data-contents-toggle]').click();
        assert.equal(await page.locator('[data-contents-sheet]').isVisible(), true);
        await page.keyboard.press('Escape');
        assert.equal(page.url(), url);
      }
    }
  } finally { await browser.close(); }
});
