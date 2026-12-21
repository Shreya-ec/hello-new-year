import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
for (const [width, height] of [
  [320, 568],
  [390, 844],
  [430, 932],
  [768, 1024],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForSelector("#roll-shade", { state: "attached" });
  const cdp = await page.context().newCDPSession(page);
  const [startX, startY] = await page
    .locator(".gripFocus")
    .evaluate((el) => [
      parseFloat(el.style.left) / 100,
      parseFloat(el.style.top) / 100,
    ]);
  const drag = async (type, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: type === "End" ? [] : [{ x: startX * width, y: y * height }],
    });
  const tip = () =>
    page.locator(".gripFocus").evaluate((el) => parseFloat(el.style.top));
  const progress = () => page.locator(".book").getAttribute("data-progress");
  assert(startX > 0.7 && startY < 0.26);
  await drag("Start", startY);
  for (const y of [0.37, 0.39, 0.415, 0.45, 0.48, 0.5]) await drag("Move", y);
  await drag("End");
  await page.waitForTimeout(320);
  assert.equal(await progress(), "50");
  assert(Math.abs((await tip()) - 50) < 0.7);
  const parked = await tip();
  await page.waitForTimeout(220);
  assert.equal(await tip(), parked);
  await drag("Start", 0.5);
  await drag("Move", 0.59);
  await page.waitForTimeout(230);
  assert.equal(await progress(), "59");
  await drag("Move", 0.605);
  await page.locator('[data-sheet="night"]').waitFor({ timeout: 5000 });
  await drag("End");
  assert.equal(await page.evaluate(() => scrollY), 0);
  console.log(
    "PASS tip aligned, pause at 50, hold at 59, auto-turn while touching",
    width,
  );
  await page.close();
}
await browser.close();
