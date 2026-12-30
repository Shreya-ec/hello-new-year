import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 320, 1366]) {
    const mobile = width < 500;
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 844 },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(6000);
    await page.goto(base + "#stories");
    const grip = page.locator(".pageGrip");
    await page.locator('.book:not([data-cover="initial"])').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const closed = async () => {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.keyboard.press("PageDown");
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => scrollY), 0);
      for (const selector of [".journey", "footer", "header"])
        assert.equal(await page.locator(selector).isVisible(), false, selector);
      assert.equal(
        await page.getByRole("link", { name: "Create my Wish Jar" }).count(),
        0,
      );
    };
    await closed();
    for (let i = 0; i < 5; i++) await grip.press("ArrowDown");
    assert.equal(
      await page.locator(".book").getAttribute("data-progress"),
      "50",
    );
    await closed();
    await grip.press("ArrowDown");
    if (width !== 320) await closed();
    await page.locator('header[data-reading="stories"]').waitFor();
    await page.waitForTimeout(360);
    assert(await page.locator("footer").isVisible());
    const hello = page.locator("header .brandHello");
    const initial = await hello.boundingBox();
    for (const id of ["dream", "traditions", "play", "celebrate", "stories"]) {
      await page
        .locator("#" + id)
        .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      await page.locator('header[data-reading="' + id + '"]').waitFor();
      assert.deepEqual(await hello.boundingBox(), initial);
    }
    await page.close();
    console.log(
      "PASS closed cover, parked fold, chapter link and stationary wordmark",
      width,
    );
  }
} finally {
  await browser.close();
}
