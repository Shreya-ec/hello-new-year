import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { expectSharePreview } from "./share-preview.mjs";
const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 768, 1366]) {
    const touch = width < 1000;
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 844 },
      isMobile: touch,
      hasTouch: touch,
      reducedMotion: width === 390 ? "no-preference" : "reduce",
    });
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const click = async (locator) => (touch ? locator.tap() : locator.click());
    const tap = (name) => click(btn(name));
    const canvas = page.locator("canvas");
    const shot = async (name) => {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflow",
      );
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
        });
    };
    await page.goto(base + "reflect/2026-wrapped/");
    await btn("A trip").waitFor();
    await tap("Continue");
    await btn("A long hug").waitFor();
    await page.locator("textarea").fill("Keep this in the long version");
    await page.reload();
    await page.locator("textarea").waitFor();
    assert.equal(
      await page.locator("textarea").inputValue(),
      "Keep this in the long version",
    );
    await page.goto(base);
    await page.locator(".pageGrip").press("Enter");
    await page.locator('.book[data-sheet="night"]').waitFor();
    for (const chapter of ["wish-jar", "play", "stories"]) {
      await page
        .locator("#" + chapter)
        .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      await shot(chapter);
    }
    await click(page.getByRole("link", { name: "Revisit my year" }));
    await page.getByText("What made you happiest in 2026?").waitFor();
    await shot("quick");
    assert.equal(await page.evaluate(() => scrollY), 0);
    await tap("A trip");
    await tap("Continue");
    await btn("My family").waitFor();
    await page.waitForTimeout(500);
    await tap("My family");
    await tap("Continue");
    await btn("Overthinking").waitFor();
    await shot("leaving");
    await tap("Overthinking");
    await page.reload();
    await btn("Overthinking").waitFor();
    assert.equal(
      await btn("Overthinking").getAttribute("aria-pressed"),
      "true",
    );
    await tap("Reveal recap");
    await canvas.waitFor();
    await shot("snapshot");
    const label = await canvas.getAttribute("aria-label");
    assert.match(label, /A trip.*My family.*Overthinking/);
    assert(!label.includes("long version"));
    const downloaded = page.waitForEvent("download");
    await tap("Download PNG");
    const file = await downloaded;
    const meta = await sharp(await file.path()).metadata();
    assert.equal(meta.width, 1200);
    assert.equal(meta.height, 1500);
    await page.evaluate(() =>
      Object.defineProperty(navigator, "canShare", { value: () => false }),
    );
    await expectSharePreview(
      page,
      btn("Share"),
      undefined,
      "/reflect/2026-wrapped/#quick",
    );
    await tap("Edit answers");
    await tap("A night with friends");
    await tap("Open all six chapters");
    const chapters = page.locator("aside[data-revealed]");
    await chapters.waitFor();
    const current = chapters.locator(
      touch ? "select" : '[aria-current="step"]',
    );
    assert(await current.evaluate((el) => el === document.activeElement));
    await shot("chapters");
    assert(
      await current.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return (
          rect.top >= 0 &&
          rect.bottom <= innerHeight &&
          getComputedStyle(el).backgroundColor === "rgb(255, 243, 217)"
        );
      }),
    );
    assert.equal(
      await page.locator("textarea").inputValue(),
      "Keep this in the long version",
    );
    await tap("See my recap");
    await canvas.waitFor();
    const full = await canvas.getAttribute("aria-label");
    assert.match(full, /A night with friends.*long version/);
    assert(!full.includes("Overthinking"));
    if (width === 390) {
      await tap("Quick Rewind");
      await btn("A trip").waitFor();
      await page.locator("textarea").fill("A summer picnic");
      await tap("Continue");
      await btn("My family").waitFor();
      await page.waitForTimeout(500);
      await page.locator("textarea").fill("");
      await tap("Continue");
      await btn("Overthinking").waitFor();
      await page.waitForTimeout(500);
      await tap("Overthinking");
      await tap("Reveal recap");
      await canvas.waitFor();
      assert.match(await canvas.getAttribute("aria-label"), /A summer picnic/);
      assert.doesNotMatch(
        await canvas.getAttribute("aria-label"),
        /My family|Overthinking|long version/,
      );
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      "PASS",
      width,
      "quick recap, reload, download, edit and full scrapbook bookmark",
    );
  }
} finally {
  await browser.close();
}
