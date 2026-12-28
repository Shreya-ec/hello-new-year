import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
try {
  for (const [width, height, showsLead] of [
    [320, 568, false],
    [375, 667, false],
    [667, 375, false],
    [360, 740, true],
    [390, 844, true],
    [1366, 820, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: Math.min(width, height) < 600,
      isMobile: Math.min(width, height) < 600,
      timezoneId: "UTC",
    });
    page.setDefaultTimeout(7000);
    await page.clock.setFixedTime(new Date("2026-12-31T23:59:48Z"));
    await page.goto(base);
    await page.locator(".pageGrip").press("Enter");
    await page.locator('.book[data-sheet="night"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const digits = page.locator(".heroCopy .counterValue");
    await page.waitForFunction(
      () =>
        document.querySelector(".heroCopy .counterValue:last-of-type") &&
        [...document.querySelectorAll(".heroCopy .counterValue")].at(-1)
          .textContent === "12",
    );
    const lead = await page.locator(".heroLead").boundingBox();
    assert.equal(Boolean(lead), showsLead);
    const actions = await page.locator(".heroCopy .actions").boundingBox();
    assert(actions.y + actions.height <= height);
    if (width < 600) {
      const copy = lead ?? (await page.locator(".heroCopy h2").boundingBox());
      assert(actions.y - copy.y - copy.height >= 12);
    }
    const last = digits.last();
    const position = await last.boundingBox();
    const cells = last.locator("span");
    const tens = await cells.first().elementHandle();
    const ones = await cells.last().elementHandle();
    await page.clock.setFixedTime(new Date("2026-12-31T23:59:49Z"));
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll(".heroCopy .counterValue")].at(-1)
          .textContent === "11",
    );
    assert(await tens.evaluate((el) => el.isConnected));
    assert(!(await ones.evaluate((el) => el.isConnected)));
    const motion = () =>
      cells.last().evaluate((el) => getComputedStyle(el).animationName);
    assert.equal(await motion(), "countIn");
    assert.deepEqual(await last.boundingBox(), position);
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await motion(), "none");
    await page.clock.setFixedTime(new Date("2027-01-01T00:00:00Z"));
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.locator(".heroCopy").getByText("Happy New Year!").waitFor();
    await page.close();
    console.log(
      "PASS hero spacing, ticking digits, stable labels, reduced motion and rollover",
      width,
    );
  }
} finally {
  await browser.close();
}
