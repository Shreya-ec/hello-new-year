import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height, motion] of [
    [390, 844, true],
    [320, 568, false],
    [1366, 820, true],
  ]) {
    const mobile = width < 600;
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: motion ? "no-preference" : "reduce",
    });
    page.setDefaultTimeout(6000);
    await page.goto(base + "?preview=1");
    const cover = page.locator(
      '.book[data-sheet="day"]:not([data-cover="initial"])',
    );
    const grip = page.locator(".pageGrip");
    await cover.waitFor();
    const tip = () =>
      page
        .locator(".gripFocus")
        .evaluate((el) => [
          (parseFloat(el.style.left) * innerWidth) / 100,
          (parseFloat(el.style.top) * innerHeight) / 100,
        ]);
    const rest = await tip();
    const observe = async () =>
      page.evaluate(async () => {
        const path = document.querySelector('[fill="url(#paper-gold)"]');
        const shapes = new Set();
        const start = performance.now();
        while (performance.now() - start < 2800) {
          shapes.add(path.getAttribute("d"));
          await new Promise(requestAnimationFrame);
        }
        return shapes.size;
      });
    const shapes = await observe();
    assert(
      mobile && motion ? shapes > 4 : shapes === 1,
      JSON.stringify({ width, shapes }),
    );
    assert.deepEqual(await tip(), rest);
    assert.equal(await cover.getAttribute("data-progress"), "0");
    assert.equal(await page.locator(".journey").isVisible(), false);
    if (mobile) {
      await page.touchscreen.tap(width * 0.28, height * 0.23);
      if (motion) {
        await page.waitForFunction(
          (y) =>
            (parseFloat(document.querySelector(".gripFocus").style.top) *
              innerHeight) /
              100 >
            y + 4,
          rest[1],
        );
      } else {
        await page.waitForTimeout(540);
        assert.deepEqual(await tip(), rest);
      }
      assert.equal(await cover.getAttribute("data-progress"), "0");
    }
    await grip.press("Enter");
    await page.getByRole("link", { name: "Let’s begin" }).click();
    await page.locator("header[data-reading=stories]").waitFor();
    await page.getByRole("link", { name: "Revisit my year" }).click();
    await page.waitForURL("**/reflect/2026-wrapped/#quick");
    await page.goBack();
    await page.locator("header[data-reading=stories]").waitFor();
    await page.reload();
    await cover.waitFor();
    assert.equal(new URL(page.url()).hash, "");
    assert.equal(new URL(page.url()).search, "?preview=1");
    assert.equal(await cover.getAttribute("data-progress"), "0");
    assert.equal(await page.evaluate(() => scrollY), 0);
    if (mobile && motion) {
      await page.waitForFunction(
        (y) =>
          (parseFloat(document.querySelector(".gripFocus").style.top) *
            innerHeight) /
            100 >
          y + 5,
        rest[1],
      );
      const [x, y] = await tip();
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x - 65, y: y + 135 }],
      });
      await page.waitForTimeout(180);
      const parked = await tip();
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await page.waitForTimeout(1150);
      assert.deepEqual(await tip(), parked);
      assert(
        Math.abs(parked[0] - x + 65) < 1 && Math.abs(parked[1] - y - 135) < 1,
      );
      await page.reload();
      await cover.waitFor();
    }
    await grip.press("Enter");
    await page.locator('[data-sheet="night"]').waitFor();
    assert.equal(await page.evaluate(() => scrollY), 0);
    await page.getByRole("link", { name: "Revisit my year" }).waitFor();
    await page.close();
    console.log(
      "PASS curl frames, Back, reload and first chapter",
      width,
      shapes,
    );
  }
} finally {
  await browser.close();
}
