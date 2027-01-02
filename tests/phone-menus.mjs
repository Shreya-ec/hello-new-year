import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
try {
  for (const width of [320, 390, 430]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(8000);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const link = (name) => page.getByRole("link", { name, exact: true });
    const y = () => page.evaluate(() => scrollY);
    const shot = async (name) => {
      if (process.env.SHOTS)
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
        });
    };
    await page.goto(base);
    await page.locator(".pageGrip").press("Enter");
    await link("Vision Board").tap();
    await button("Menu").waitFor();
    const nav = page.locator("#main-nav");
    assert.equal(await nav.isVisible(), false);
    assert.equal((await page.locator(".coverNav").boundingBox()).height, 54);
    await button("Menu").tap();
    await button("Saved work").waitFor();
    await page.keyboard.press("Escape");
    await nav.waitFor({ state: "hidden" });
    for (const [chapter, title, links, slug] of [
      ["Reflect", "Leave It in 2026", ["Let it go"], "reflect/leave-it/"],
      [
        "Create",
        "Creative tools",
        [
          "Bucket List",
          "Letter to Future Self",
          "Greeting Cards",
          "All creative tools",
        ],
        "create/future-self/",
      ],
    ]) {
      await button("Menu").tap();
      await link(chapter).tap();
      await nav.waitFor({ state: "hidden" });
      const group = page.getByRole("group", { name: title });
      await group.waitFor();
      assert.equal(await group.getByRole("link").count(), links.length);
      if (chapter === "Create") {
        assert.deepEqual(
          await group.locator("strong").allTextContents(),
          links.slice(0, 3),
        );
        const canvas = page.locator("#dream canvas");
        await canvas.waitFor();
        const box = await canvas.boundingBox();
        const touch = await page.context().newCDPSession(page);
        const swipe = (type, fraction) =>
          touch.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: fraction
              ? [{ x: box.x + fraction * box.width, y: box.y + box.height / 2 }]
              : [],
          });
        await swipe("touchStart", 0.8);
        await swipe("touchMove", 0.5);
        await swipe("touchMove", 0.2);
        await swipe("touchEnd");
        await touch.detach();
        await page
          .locator("#dream")
          .getByText("Growth", { exact: true })
          .waitFor();
        const start = link("Start creating");
        assert.match(await start.getAttribute("href"), /#template-7$/);
        await button("Previous template").tap();
        assert.match(await start.getAttribute("href"), /#template-0$/);
      }
      const target = links[1] || links[0];
      for (const label of ["Memory Scrapbook", "Gratitude Journal"])
        assert.equal(await link(label).count(), 0);
      for (const label of links) {
        const box = await link(label).boundingBox();
        assert(
          box &&
            box.height >= 44 &&
            box.x >= 0 &&
            box.x + box.width <= width + 1,
          label,
        );
      }
      await link(target).evaluate((el) =>
        el.scrollIntoView({ block: "center" }),
      );
      await page.waitForTimeout(300);
      await shot(chapter);
      const from = await y();
      await link(target).tap();
      await page.waitForURL(base + slug);
      await button("Back").tap();
      await link(target).waitFor();
      await page.waitForTimeout(500);
      await group.waitFor();
      assert(
        Math.abs((await y()) - from) < 2,
        "restore " +
          chapter +
          " at " +
          width +
          "px, from " +
          from +
          " to " +
          (await y()),
      );
      assert(await link(target).isVisible());
    }
    await button("Menu").tap();
    await link("Celebrate").tap();
    assert.equal(
      await page.locator("#traditions a[target=_blank]:visible").count(),
      0,
    );
    await button("Previous destination").tap();
    await page.getByRole("heading", { name: "108 Chimes" }).waitFor();
    assert.equal(await button("Download").count(), 0);
    await link("Explore all 10 traditions").tap();
    await page.waitForURL("**/explore/#traditions-japan");
    await button("Japan").waitFor();
    await button("Download").evaluate((el) =>
      el.scrollIntoView({ block: "center" }),
    );
    await shot("traditions");
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      button("Download").tap(),
    ]);
    assert.match(file.suggestedFilename(), /japan.*\.png/i);
    assert.equal(
      await page
        .getByRole("group", { name: "Choose a country" })
        .getByRole("button")
        .count(),
      10,
    );
    await page.close();
    console.log(
      "PASS phone menus, return position, card export and full gallery",
      width,
    );
  }
} finally {
  await browser.close();
}
