import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1366, 820],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 600,
      isMobile: width < 600,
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
    const actions = await page.locator(".heroCopy .actions").boundingBox();
    assert(actions.y + actions.height <= height);
    if (width < 600) assert(actions.y - lead.y - lead.height >= 12);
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
