import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-chromium";

const site = process.env.READER_TEST_URL;
test("homepage name types in place with one caret and respects reduced motion", { skip: !site }, async () => {
  const browser = await chromium.launch({ channel: process.env.READER_BROWSER_CHANNEL || undefined });
  try {
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
      await page.goto(site);
      const title = page.getByRole("heading", { name: "José Cabeda", exact: true });
      const ink = title.locator(".ink");
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await ink.innerText(), "José Cabeda");
      assert.equal(await ink.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
      const box = await ink.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= width);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const frames = await ink.evaluate(el => {
        const animations = el.getAnimations({ subtree: true });
        animations.forEach(a => a.pause());
        const chars = Array.from(el.children);
        return [50, 210, 550, 630, 1000, 1300, 2700].map(time => {
          animations.forEach(a => { a.currentTime = time; });
          const text = chars.filter(c => getComputedStyle(c).opacity === "1").map(c => c.textContent).join("");
          const cursors = [el, ...chars].flatMap((node, i) =>
            getComputedStyle(node, i ? "::after" : "::before").opacity === "1" ? [i] : []);
          return { text, cursors, width: el.getBoundingClientRect().width };
        });
      });
      assert.deepEqual(frames.map(f => f.text), ["", "J", "José", "José ", "José Cab", "José Cabeda", "José Cabeda"]);
      for (const [i, frame] of frames.entries()) {
        assert.equal(frame.width, box.width);
        assert.deepEqual(frame.cursors, i === frames.length - 1 ? [] : [frame.text.length]);
      }
      await page.close();
    }
  } finally { await browser.close(); }
});

test("a deliberate tap retypes the name even when the automatic intro is disabled", { skip: !site }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    await page.goto(site);
    const letters = page.locator(".ink-char");
    assert.equal(await letters.first().evaluate(el => getComputedStyle(el).opacity), "1");
    await page.locator(".name-replay").tap();
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".ink-char")).opacity === "0");
    await page.waitForFunction(() => !document.querySelector(".ink[data-erasing]"));
    assert.ok(await letters.evaluateAll(chars => chars.every(el => getComputedStyle(el).opacity === "1")));
  } finally { await browser.close(); }
});
