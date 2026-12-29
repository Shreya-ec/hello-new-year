import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = (process.env.BASE || "http://127.0.0.1:3177/") + "explore/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const width of [390, 820, 1440]) {
    const mobile = width < 1000;
    const page = await browser.newPage({
      viewport: { width, height: width === 820 ? 1024 : 880 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(6500);
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = async (name) =>
      mobile ? button(name).tap() : button(name).click();
    const heading = (name) =>
      page.getByRole("heading", { name, exact: true }).waitFor();
    await page.goto(base + "#ideas");
    await heading("A two-film time capsule");
    assert.equal(
      await page
        .getByRole("group", { name: "Celebration styles" })
        .getByRole("button")
        .count(),
      7,
    );
    for (const [label, title] of [
      ["Solo & peaceful", "A table for one"],
      ["Family celebrations", "The recipe relay"],
      ["Romantic celebrations", "A year in three courses"],
      ["Outdoor experiences", "Meet the first light"],
      ["Cozy at home", "A two-film time capsule"],
      ["Friends & parties", "The tiny awards show"],
    ]) {
      await click(label);
      await heading(title);
      assert.equal(await button(label).getAttribute("aria-pressed"), "true");
      await page.locator("main img").evaluate((e) => e.decode());
    }
    await click("Far apart? Try a listening party");
    await heading("A long-distance listening party");
    await page.reload();
    await heading("A long-distance listening party");
    await click("Together in person? Try the awards show");
    await heading("The tiny awards show");
    await click("Year-end rituals");
    const check = page.getByRole("checkbox", { name: "I did this" });
    await check.waitFor();
    const prompt = page.locator("main h2");
    const seen = new Set();
    for (let i = 0; i < 7; i++) {
      seen.add(await prompt.innerText());
      assert.equal(await check.isChecked(), false);
      await click("Another idea");
    }
    assert.equal(seen.size, 7);
    assert.equal(await page.locator("main progress, main details").count(), 0);
    await click("Previous");
    const selected = await prompt.textContent();
    await check.check();
    await click("Another idea");
    assert.equal(await check.isChecked(), false);
    await page.reload();
    await page.getByText("Things I’ve done").click();
    await click(selected);
    assert(await check.isChecked());
    await check.uncheck();
    await page.reload();
    await click("Previous");
    assert.equal(await check.isChecked(), false);
    assert.equal(await page.locator("main details").count(), 0);
    await page.getByRole("link", { name: "Rewind 2026" }).click();
    await page.waitForURL("**/reflect/2026-wrapped/");
    await page.goto(base);
    await page.getByRole("link", { name: "Vision Board Studio" }).click();
    await page.waitForURL("**/#dream");
    const studio = page
      .locator("#dream")
      .getByRole("link", { name: "Start creating" });
    await studio.waitFor();
    assert.equal(
      await studio.getAttribute("href"),
      "/create/vision-board/#template-0",
    );
    await page.close();
    console.log(
      "PASS",
      width,
      "all plans, optional prompts, persistence, undo and related links",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
