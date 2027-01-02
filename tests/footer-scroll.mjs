import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(6500);
    await page.route("**/api/feedback", (r) => r.fulfill({ status: 204 }));
    await page.goto(base);
    await page.locator(".book:not([data-cover=initial])").waitFor();
    await page.locator(".pageGrip").press("Enter");
    await page.locator('.book[data-sheet="night"]').waitFor();
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Send a heart").waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      document
        .querySelector("#traditions")
        .scrollIntoView({ behavior: "instant" });
    });
    await page.waitForTimeout(450);
    const client = await page.context().newCDPSession(page);
    const touch = (type, y) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y ? [{ x: 38, y }] : [],
      });
    const swipe = async (from, to, delay) => {
      await touch("touchStart", height * from);
      for (let i = 1; i <= 8; i++) {
        await touch("touchMove", height * (from + ((to - from) * i) / 8));
        await page.waitForTimeout(delay);
      }
      await touch("touchEnd");
      await page.waitForTimeout(650);
    };
    const remaining = () =>
      page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight - scrollY,
      );
    const tail = await remaining();
    // Release part way through the feedback. Neither end should pull us back.
    await swipe(0.75, 0.53, 55);
    const part = await remaining();
    assert(
      part > 20 && part < tail - 20,
      width + " short swipe settled at " + part + " of " + tail,
    );
    await swipe(0.8, 0.23, 16);
    assert(Math.abs(await remaining()) < 2);
    await button("Send me a note").tap();
    await button("Close note").tap();
    await page.waitForTimeout(420);
    assert(Math.abs(await remaining()) < 2);
    await swipe(0.3, 0.49, 55);
    const reverse = await remaining();
    assert(reverse > 20 && reverse < tail - 20);
    console.log(
      "PASS",
      width,
      "short swipes, footer reachability and note dialog",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
