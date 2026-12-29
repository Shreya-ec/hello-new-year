import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [1366, 768],
  ]) {
    const mobile = width < 500;
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "no-preference",
    });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/feedback", (route) =>
      route.fulfill({ status: 204 }),
    );
    await page.route("**/feedback.json", (route) =>
      route.fulfill({ json: { enabled: true } }),
    );
    await page.addInitScript(() => {
      window.motion = [];
      document.addEventListener("animationstart", (event) => {
        if (event.target.closest(".journey,.book"))
          window.motion.push(event.animationName);
      });
    });
    const shot = async (name) => {
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
        });
    };
    const seen = async (name) =>
      page.waitForFunction(
        (name) => window.motion.some((key) => key.includes(name)),
        name,
      );
    const section = async (id) => {
      await page
        .locator("#" + id)
        .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      await page.waitForTimeout(170);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        id,
      );
    };
    const loops = () =>
      page
        .locator(".journey")
        .evaluate(
          (el) =>
            el
              .getAnimations({ subtree: true })
              .filter(
                (a) =>
                  a.effect.getTiming().iterations === Infinity &&
                  a.playState === "running",
              ).length,
        );
    await page.clock.setFixedTime(new Date("2026-12-30T10:00:00Z"));
    await page.goto(base);
    await page.locator(".book:not([data-cover=initial])").waitFor();
    await page.locator(".pageGrip").press("Enter");
    await page.locator('.book[data-sheet="night"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await seen("yearShine");
    await section("stories");
    await seen("layPhoto");
    await seen("paperFlutter");
    assert.equal(await loops(), 0);
    await shot("reflect");
    await section("dream");
    await seen("placePrint");
    assert.equal(await page.locator("#dream [data-entered] > b").count(), 0);
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll("#dream img")].filter(
          (img) => img.naturalWidth,
        ).length >= 3,
    );
    await page.waitForTimeout(400);
    await shot("dream");
    const firstPhoto = page.locator("#dream img").first();
    const initial = await firstPhoto.getAttribute("src");
    await page.getByLabel("Next template").click();
    assert.notEqual(await firstPhoto.getAttribute("src"), initial);
    await section("traditions");
    if (mobile) await seen("turnGlobe");
    await seen("settle");
    const grapes = page.locator('#traditions article[data-motif="grapes"]');
    assert.equal(await grapes.locator("b").count(), 12);
    assert.equal(await loops(), 0);
    await shot("globe");
    await section("wish-jar");
    await seen("rockGlass");
    await shot("jar");
    const sample = page.locator("#jar-sample");
    const message = await sample.innerText();
    await page.getByRole("button", { name: "Read another wish" }).click();
    await seen("popLid");
    await seen("flyOut");
    assert.notEqual(await sample.innerText(), message);
    await page.waitForTimeout(190);
    await shot("pop");
    await section("celebrate");
    await seen("roll");
    await seen("trail");
    await page.waitForSelector("#wish-jar [data-in-view]", {
      state: "detached",
    });
    await shot("midnight");
    await page.getByRole("button", { name: "Send a heart" }).click();
    await seen("sendLove");
    await section("stories");
    assert.equal(await loops(), 0);
    assert.equal(
      await page.evaluate(
        () => window.motion.filter((n) => n.includes("layPhoto")).length,
      ),
      1,
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await section("traditions");
    assert.equal(
      await grapes.evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    await section("wish-jar");
    await page.getByRole("button", { name: "Read another wish" }).click();
    assert.equal(
      await page
        .locator(".journey")
        .evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "entry, preview, jar, clock, heart, offscreen and reduced motion",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
