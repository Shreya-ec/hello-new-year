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
    await page.locator(".heroCopy a").last().waitFor({ state: "visible" });
    assert.equal(
      await page.locator(".book .count, [role=timer], #celebrate").count(),
      0,
    );
    assert.deepEqual(
      (await page.locator(".heroCopy a").allTextContents()).map((label) =>
        label.trim(),
      ),
      ["Take the Era Quiz", "Vision Board", "My Bucket List"],
    );
    const lead = await page.locator(".heroLead").boundingBox();
    assert.equal(Boolean(lead), showsLead);
    const actions = await page.locator(".heroCopy .actions").boundingBox();
    assert(actions.y + actions.height <= height);
    if (width < 600) {
      const copy = lead ?? (await page.locator(".heroCopy h2").boundingBox());
      assert(actions.y - copy.y - copy.height >= 12);
    }
    await page.clock.setFixedTime(new Date("2027-01-02T00:00:00Z"));
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    assert.equal(await page.locator(".heroCopy a:visible").count(), 3);
    assert.equal(await page.getByRole("timer").count(), 0);
    await page.close();
    console.log("PASS January shortcuts, spacing and no countdown", width);
  }
} finally {
  await browser.close();
}
