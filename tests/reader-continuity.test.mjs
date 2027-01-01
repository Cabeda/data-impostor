import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-chromium";

const site = process.env.READER_TEST_URL;
test("voice errors, seeking, sleep and resuming from the library", { skip: !site }, async () => {
  const browser = await chromium.launch({ channel: process.env.READER_BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.clock.install();
    await page.addInitScript(() => {
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      Object.defineProperty(window, "speechSynthesis", { value: {
        getVoices: () => localStorage.voice ? [{ lang: "en", voiceURI: "english" }] : [],
        speak(line) { window.line = line; }, cancel() {}, resume() {}, pause() {},
      } });
    });
    await page.goto(site + "/blog/20261105-writing-for-listeners/");
    await page.locator("[data-listen-toggle]").click();
    const status = page.locator("[data-audio-status]");
    assert.match(await status.innerText(), /No English voice/);
    await page.evaluate(() => { localStorage.voice = "yes"; });
    await page.locator("[data-audio-toggle]").click();
    await page.evaluate(() => window.line.onerror({ error: "synthesis-failed" }));
    assert.match(await status.innerText(), /retry/);
    await page.locator("[data-audio-toggle]").click();
    await page.locator("[data-rate]").selectOption("1.5");
    await page.locator("[data-seek]").fill("24");
    await page.locator("[data-jump='1']").click();
    assert.equal(await page.locator("[data-seek]").inputValue(), "25");
    const text = await page.evaluate(() => window.line.text);
    await page.locator("[data-more]").click();
    await page.locator("[data-sleep]").selectOption("5");
    await page.clock.fastForward(300100);
    assert.equal(await status.innerText(), "Paused");
    await page.goto(site);
    await page.getByText("Resume listening").click();
    await page.waitForFunction(() => window.line);
    assert.equal(await page.evaluate(() => window.line.text), text);
    assert.equal(await page.locator("[data-rate]").inputValue(), "1.5");
    await page.locator("[data-close-player]").click();
    assert.equal(await page.locator("[data-audio-dock]").isVisible(), false);
  } finally { await browser.close(); }
});

test("listen from the reading position and follow again after manually scrolling", { skip: !site }, async () => {
  const browser = await chromium.launch({ channel: process.env.READER_BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 700 } });
    await page.addInitScript(() => {
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      Object.defineProperty(window, "speechSynthesis", { value: {
        getVoices: () => [{ lang: "en", voiceURI: "english" }],
        speak() {}, cancel() {}, resume() {}, pause() {},
      } });
    });
    await page.goto(site + "/blog/20261105-writing-for-listeners/");
    await page.evaluate(() => scrollTo(0, 2450));
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("di:library:v1"))[0].percent > 0);
    await page.evaluate(() => scrollBy(0, -150));
    await page.locator(".reader-menu summary").click();
    await page.locator("[data-listen-here]").click();
    assert.ok(Number(await page.locator("[data-seek]").inputValue()) > 0);
    await page.mouse.wheel(0, 500);
    await page.locator("[data-audio-locate]").click();
    assert.equal(await page.locator("[data-audio-locate]").isVisible(), false);
    await page.locator("[data-settings-toggle]").first().click();
    await page.locator('[data-pref-value="dusk"]').click();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dusk");
    assert.equal(await page.locator("[data-audio-dock]").isVisible(), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally { await browser.close(); }
});
