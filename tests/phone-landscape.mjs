import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [568, 320],
    [667, 375],
    [844, 390],
    [932, 430],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(7000);
    await page.route("**/api/feedback", (r) => r.fulfill({ status: 204 }));
    await page.goto(base);
    await page.locator('.book[data-cover="compact"]').waitFor();
    await page.touchscreen.tap(width - 30, 28);
    await page.getByRole("link", { name: "Let’s begin" }).tap();
    await page.locator('header[data-reading="stories"]').waitFor();
    const client = await page.context().newCDPSession(page);
    async function swipe(target) {
      const r = await target.boundingBox();
      const y = r.y + r.height / 2;
      for (const fraction of [0.85, 0.55, 0.15]) {
        await client.send("Input.dispatchTouchEvent", {
          type: fraction === 0.85 ? "touchStart" : "touchMove",
          touchPoints: [{ x: r.x + r.width * fraction, y }],
        });
      }
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
    for (const id of [
      "stories",
      "dream",
      "traditions",
      "play",
      "wish-jar",
      "celebrate",
    ]) {
      const section = page.locator("#" + id);
      await section.evaluate((e) =>
        e.scrollIntoView({ behavior: "instant", block: "start" }),
      );
      await page.locator('header[data-reading="' + id + '"]').waitFor();
      await page.waitForTimeout(350);
      const visible = async () => {
        const clipped = await section.evaluate((el) => {
          const bar = document
            .querySelector("header")
            .getBoundingClientRect().bottom;
          return [...el.querySelectorAll("button,a")]
            .filter((c) => {
              const r = c.getBoundingClientRect();
              return (
                c.offsetWidth &&
                (r.y < bar - 1 ||
                  r.bottom > innerHeight + 1 ||
                  r.x < 0 ||
                  r.right > innerWidth + 1 ||
                  r.height < 44 ||
                  r.width < 44)
              );
            })
            .map((c) => c.ariaLabel || c.innerText);
        });
        assert.deepEqual(clipped, [], width + " " + id);
      };
      await visible();
      if (id === "dream" || id === "traditions") {
        const canvas = section.locator("canvas");
        await canvas.waitFor();
        const before = await page.evaluate(() => scrollY);
        await swipe(canvas);
        await section
          .getByText(id === "dream" ? "Growth" : "Pack a Wish", { exact: true })
          .waitFor();
        await visible();
        assert(Math.abs(before - (await page.evaluate(() => scrollY))) < 2);
      }
    }
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await page.close();
    console.log("PASS landscape tap targets and template/globe swipes", width);
  }
} finally {
  await browser.close();
}
