import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1366]) {
    const phone = width < 500;
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      hasTouch: phone,
      isMobile: phone,
      reducedMotion: "no-preference",
    });
    page.setDefaultTimeout(10000);
    const click = (loc) => (phone ? loc.tap() : loc.click());
    const menu = (name) =>
      page.locator("#main-nav").getByRole("link", { name, exact: true });
    await page.goto(base);
    await page.locator(".book:not([data-cover=initial])").waitFor();
    await page.locator(".pageGrip").press("Enter");
    await page.locator('.book[data-sheet="night"]').waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.positions = [];
      addEventListener("scroll", () => window.positions.push(scrollY));
    });
    async function follow(link, id, reduced = false) {
      if (phone && id !== "wishing" && !(await link.isVisible()))
        await click(page.getByRole("button", { name: "Menu", exact: true }));
      const start = await page.evaluate(() => {
        window.positions = [];
        return scrollY;
      });
      await click(link);
      await page.waitForURL("**/#" + id);
      await page.waitForFunction((id) => {
        const el = document.getElementById(id);
        return (
          el &&
          Math.abs(
            el.getBoundingClientRect().top -
              parseFloat(getComputedStyle(el).scrollMarginTop),
          ) < 1.5
        );
      }, id);
      const moves = await page.evaluate(
        (start) =>
          window.positions.filter(
            (y) => Math.abs(y - start) > 2 && Math.abs(y - scrollY) > 2,
          ).length,
        start,
      );
      assert.equal(
        moves > 0,
        !reduced,
        width + "px #" + id + " intermediate positions " + moves,
      );
    }
    await follow(
      page.getByRole("link", { name: "Explore the experience" }),
      "wishing",
    );
    await follow(menu("Play"), "play");
    const wheel = page.getByRole("button", { name: "Spin for a surprise" });
    const geometry = () =>
      wheel.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return [
          rect.top + scrollY,
          rect.width,
          getComputedStyle(el.querySelector("span")).transform,
        ];
      });
    const before = await geometry();
    if (!phone) await wheel.hover();
    // Move one chapter with a real swipe or one mouse-wheel notch. A small
    // programmatic scrollBy now correctly settles back onto Play.
    if (phone) {
      const client = await page.context().newCDPSession(page);
      const touch = (type, y) =>
        client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: y ? [{ x: 42, y }] : [],
        });
      await touch("touchStart", 680);
      for (let y = 620; y >= 260; y -= 60) {
        await touch("touchMove", y);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd");
    } else await page.mouse.wheel(0, 100);
    await page.waitForFunction(() => {
      const el = document.getElementById("celebrate");
      return (
        Math.abs(
          el.getBoundingClientRect().top -
            parseFloat(getComputedStyle(el).scrollMarginTop),
        ) < 1.5
      );
    });
    await page.waitForTimeout(180);
    assert.deepEqual(await geometry(), before);
    await follow(menu("Play"), "play");
    await follow(menu("Midnight"), "celebrate");
    await follow(menu("Create"), "dream");
    await follow(menu("Reflect"), "stories");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await follow(menu("Create"), "dream", true);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    if (phone)
      await click(page.getByRole("button", { name: "Cards, letters & more" }));
    await page.getByRole("link", { name: "Bucket List", exact: true }).click();
    await page.waitForURL("**/create/bucket-list/");
    if (phone)
      await click(page.getByRole("button", { name: "Menu", exact: true }));
    await follow(menu("Celebrate"), "traditions");
    await page.close();
    console.log(
      "PASS chapter motion, repeated link, wheel geometry, reduced motion and return from activity",
      width,
    );
  }
} finally {
  await browser.close();
}
