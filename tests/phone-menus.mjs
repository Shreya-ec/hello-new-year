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
    await link("Explore the experience").tap();
    await button("Menu").waitFor();
    const nav = page.locator("#main-nav");
    assert.equal(await nav.isVisible(), false);
    assert.equal((await page.locator(".coverNav").boundingBox()).height, 54);
    await button("Menu").tap();
    await button("Saved work").waitFor();
    await page.keyboard.press("Escape");
    await nav.waitFor({ state: "hidden" });
    for (const [chapter, title, links, slug] of [
      [
        "Reflect",
        "More ways to reflect",
        ["Memory Scrapbook", "Leave It in 2026"],
        "reflect/leave-it/",
      ],
      [
        "Create",
        "Cards, letters & more",
        ["Bucket List", "Letter to Future Self", "Greeting Cards"],
        "create/future-self/",
      ],
    ]) {
      await button("Menu").tap();
      await link(chapter).tap();
      await nav.waitFor({ state: "hidden" });
      const toggle = button(title);
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      await toggle.tap();
      for (const label of [
        "Wallpapers & Printables",
        "Guided Reset",
        "Gratitude Journal",
      ])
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
      await link(links[1]).evaluate((el) =>
        el.scrollIntoView({ block: "center" }),
      );
      await page.waitForTimeout(300);
      await shot(chapter);
      const from = await y();
      await link(links[1]).tap();
      await page.waitForURL(base + slug);
      await button("Back").tap();
      await link(links[1]).waitFor();
      await page.waitForTimeout(500);
      assert.equal(await toggle.getAttribute("aria-expanded"), "true");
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
      await toggle.tap();
      assert.equal(await link(links[1]).count(), 0);
    }
    await button("Menu").tap();
    await link("Celebrate").tap();
    assert.equal(
      await page.locator("#traditions a[target=_blank]:visible").count(),
      0,
    );
    await button("Previous destination").tap();
    await page.getByRole("heading", { name: "108 Chimes" }).waitFor();
    await button("Download").evaluate((el) =>
      el.scrollIntoView({ block: "center" }),
    );
    await shot("traditions");
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      button("Download").tap(),
    ]);
    assert.match(file.suggestedFilename(), /japan.*\.png/i);
    await link("Explore all 10 traditions").tap();
    await page.waitForURL("**/explore/#traditions-japan");
    await button("Japan").waitFor();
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
