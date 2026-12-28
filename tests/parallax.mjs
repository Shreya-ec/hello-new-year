import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height, fallback] of [
    [390, 844, false],
    [1366, 800, false],
    [320, 568, true],
    [1280, 800, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "no-preference",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (fallback) {
      // Emulate a browser without native view timelines in both JS and CSS.
      await page.addInitScript(() => {
        const supports = CSS.supports.bind(CSS);
        CSS.supports = (...args) =>
          !args[0].includes("animation-timeline") && supports(...args);
      });
      await page.route("**/*.css*", async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          /@supports\s*\(animation-timeline:\s*view\(\)\)/g,
          "@supports (unknown: no)",
        );
        await route.fulfill({ response, body });
      });
    }
    await page.goto(base);
    const book = page.locator(".book");
    const shift = (selector, pseudo = null) =>
      page
        .locator(selector)
        .first()
        .evaluate((el, pseudo) => {
          const style = getComputedStyle(el, pseudo);
          return parseFloat(style.translate.split(" ")[1] || "0");
        }, pseudo);
    const scroll = async (y) => {
      await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
      await page.waitForTimeout(150);
    };
    assert.equal(await shift(".book", "::before"), 0);
    await page.locator(".pageGrip").press("Enter");
    await page.locator('.book[data-sheet="night"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    // Sample the layers mid-gesture without snapping the test's scrollTo calls.
    await page.addStyleTag({
      content: "html {scroll-snap-type: none !important}",
    });
    const touch = width < 500;
    const distance = Math.round(height * 0.35);
    const title = page.locator(".nextSheet .printedYear");
    const top = (await title.boundingBox()).y;
    await scroll(distance);
    const drift = await shift(".book", "::before");
    assert(
      touch ? drift === 0 : drift > 15 && drift < distance,
      "Only desktop skies move more slowly than the type",
    );
    assert(Math.abs((await title.boundingBox()).y - (top - distance)) < 1);
    assert.equal(
      await book.evaluate((el) => el.style.getPropertyValue("--pass") !== ""),
      fallback && !touch,
    );
    await scroll(0);
    assert.equal(await shift(".book", "::before"), 0);
    const album = '#stories [data-depth="near"]';
    const center = await page.locator(album).evaluate((el) => {
      const r = el.closest("[data-scene]").getBoundingClientRect();
      return Math.round(r.top + scrollY + (r.height - innerHeight) / 2);
    });
    await scroll(center - 140);
    const entering = await shift(album);
    await scroll(center + 140);
    const leaving = await shift(album);
    const far = await shift('#stories [data-depth="far"]');
    if (touch) assert.deepEqual([entering, leaving, far], [0, 0, 0]);
    else assert(entering > 0 && leaving < 0 && far > 0);
    assert.equal(await shift("#play", "::after"), 0);
    await scroll(center - 140);
    assert(Math.abs((await shift(album)) - entering) < 0.5);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await scroll(center + 140);
    assert.equal(await shift(album), 0);
    await scroll(distance);
    assert.equal(await shift(".book", "::before"), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      "PASS scroll depth, direction, stationary type and reduced motion",
      width,
      fallback ? "fallback" : "native",
    );
  }
} finally {
  await browser.close();
}
