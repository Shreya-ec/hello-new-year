import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
const errors = [];
try {
  const ticking = await browser.newPage({ timezoneId: "Europe/London" });
  ticking.setDefaultTimeout(6000);
  await ticking.clock.install({ time: new Date("2026-12-31T23:59:00Z") });
  await ticking.clock.pauseAt(new Date("2026-12-31T23:59:49.999Z"));
  await ticking.goto(base + "midnight/");
  await ticking.locator(".digits").waitFor();
  const seconds = ticking.getByRole("timer");
  const invitation = ticking.getByRole("link", { name: "Open my Wish Jar" });
  await ticking.clock.runFor(1);
  for (let i = 10; i >= 1; i--) {
    await ticking
      .getByRole("timer", {
        name: i + (i === 1 ? " second left" : " seconds left"),
        exact: true,
      })
      .waitFor();
    assert.equal(await invitation.count(), 0);
    await ticking.clock.runFor(999);
    assert.equal(await seconds.textContent(), String(i));
    await ticking.clock.runFor(1);
  }
  await invitation.waitFor();
  assert.equal(await invitation.getAttribute("href"), "/play/wish-jar/");
  await ticking.getByText("Happy New Year!").waitFor();
  assert.equal(await ticking.getByRole("timer").count(), 0);
  await ticking.close();
  console.log("PASS scheduled timer through the exact last millisecond");
  for (const width of [390, 1366, 768, 320]) {
    const small = width <= 390;
    const page = await browser.newPage({
      viewport: {
        width,
        height: width === 320 ? 568 : width === 768 ? 1024 : 844,
      },
      timezoneId: "Pacific/Chatham",
      hasTouch: small,
      isMobile: small,
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(8000);
    page.on("pageerror", (err) => errors.push(err.message));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "canShare", {
        value: ({ files }) => files[0]?.type === "image/png",
      });
      Object.defineProperty(navigator, "share", {
        value: async ({ files, text }) => {
          window.caption = text;
          window.shared = files[0].size;
        },
      });
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => (small ? button(name).tap() : button(name).click());
    const city = page.getByRole("combobox", { name: "Countdown city" });
    const shot = async (name) => {
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " " + width,
      );
      if (process.env.SHOTS)
        await sharp(await page.screenshot())
          .resize({ width: Math.min(960, width) })
          .png()
          .toFile(process.env.SHOTS + "/" + name + width + ".png");
    };
    const jump = async (time) => {
      await page.clock.setFixedTime(new Date(time));
      await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    };
    await page.clock.setFixedTime(new Date("2026-12-19T10:15:00Z"));
    await page.goto(base + "midnight/");
    await page.getByRole("timer").waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await city.inputValue(), "");
    assert.equal(
      await button("Ambient sound").getAttribute("aria-pressed"),
      "false",
    );
    const units = () =>
      page
        .locator(".digits div")
        .evaluateAll((els) => els.map((el) => el.firstChild.textContent));
    assert.deepEqual(await units(), ["12", "00", "00", "00"]);
    const primaryAction = async () =>
      (await page.locator("main .btn:not(.alt)").first().innerText()).trim();
    assert.equal(await primaryAction(), "Make a wish");
    await shot("before");
    await jump("2026-12-31T10:14:59.860Z");
    await page.locator("[data-final=true]").waitFor();
    assert.equal(await page.getByRole("timer").textContent(), "1");
    await click("Make a wish");
    assert.equal(await city.count(), 0);
    await page.locator("textarea").fill("Private midnight note");
    await page.waitForTimeout(300);
    await shot("wish");
    await jump("2026-12-31T10:15:00Z");
    await page.getByText("Happy New Year!").waitFor();
    assert.equal(
      await page.locator("textarea").inputValue(),
      "Private midnight note",
    );
    await click("Add a wish");
    await page.getByText("Wish saved in Saved Work").waitFor();
    await click("Close");
    await city.selectOption({ label: "Los Angeles" });
    await page.locator(".digits").waitFor();
    assert.deepEqual(await units(), ["00", "21", "45", "00"]);
    await page.reload();
    await page.locator(".digits").waitFor();
    assert.equal(await city.inputValue(), "Los Angeles");
    await jump("2027-01-01T08:00:01Z");
    await page.getByText("Happy New Year!").waitFor();
    await page.waitForTimeout(900);
    assert.equal(await primaryAction(), "Open my Wish Jar");
    await shot("after");
    if (width === 320)
      assert.equal(await page.locator(".celebrate").count(), 0);
    else assert.equal(await page.locator("canvas.celebrate").count(), 1);
    await page.reload();
    await page.getByText("Happy New Year!").waitFor();
    assert.equal(await page.locator(".digits").count(), 0);
    await click("Celebration card");
    await page.locator("main input").fill("Riya");
    await page.waitForTimeout(500);
    const label = await page
      .locator("canvas[role=img]")
      .getAttribute("aria-label");
    assert.doesNotMatch(label, /Los Angeles/);
    assert.match(label, /Riya/);
    assert(!label.includes("Private midnight note"));
    await shot("card");
    if (width === 390) {
      await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const violations = await page.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          })
        ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      );
      assert.deepEqual(violations, []);
    }
    await click("Share");
    await page.waitForFunction(() => window.shared > 10000);
    assert.equal(
      await page.evaluate(() => window.caption),
      "Make your own midnight celebration card. https://hellonewyear.pages.dev/midnight/#card",
    );
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      click("Download PNG"),
    ]);
    const png = sharp(await download.path());
    const meta = await png.metadata();
    assert.deepEqual([meta.width, meta.height], [1200, 1500]);
    if (process.env.SHOTS)
      await png
        .resize(375)
        .toFile(process.env.SHOTS + "/print" + width + ".png");
    await click("Ambient sound");
    assert.equal(
      await button("Ambient sound").getAttribute("aria-pressed"),
      "true",
    );
    await click("Ambient sound");
    await click("Close");
    await city.selectOption({ label: "My timezone" });
    await page.reload();
    await page.getByText("Happy New Year!").waitFor();
    assert.equal(await city.inputValue(), "");
    await page.close();
    console.log(
      "PASS",
      width,
      "local +13:45, final second, resume, draft, persisted city, signed PNG, simulated sharing and sound",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
