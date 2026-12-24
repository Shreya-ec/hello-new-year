import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
for (const [width, height] of [
  [390, 844],
  [320, 568],
  [430, 932],
  [768, 1024],
  [844, 390],
  [568, 320],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
    reducedMotion: width === 430 ? "reduce" : "no-preference",
  });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
  const cdp = await page.context().newCDPSession(page);
  const drag = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: type === "End" ? [] : [{ x: x * width, y: y * height }],
    });
  const book = page.locator(".book");
  const current = async () =>
    book.evaluate((el) => {
      const point = el.querySelector(".gripFocus");
      if (!point) throw Error("Fold released early");
      const path = el
        .querySelector('[fill="url(#paper-gold)"]')
        .getAttribute("d");
      const parts = path.match(/[-+]?\d*\.?\d+(?:e[-+]?\d+)?/gi).map(Number);
      // Inspect the visible surface itself. The tip is halfway along the rounded
      // quadratic in either orientation.
      const pos = (i) =>
        path.includes("Q")
          ? (parts[i] + 2 * parts[i + 2] + parts[i + 4]) / 4
          : parts[i];
      return {
        x: pos(6),
        y: pos(7),
        p: el.dataset.progress,
        px: parseFloat(point.style.left) / 100,
        py: parseFloat(point.style.top) / 100,
      };
    });
  const landscape = width > height;
  const start = await current();
  const route = landscape
    ? [
        [0.83, 0.27],
        [0.72, 0.31],
        [0.65, 0.35],
        [0.61, 0.41],
        [0.65, 0.43],
        [0.5, 0.49],
      ]
    : [
        [0.72, 0.22],
        [0.68, 0.28],
        [0.64, 0.32],
        [0.57, 0.36],
        [0.54, 0.4],
        [0.58, 0.38],
        [0.55, 0.44],
        [0.51, 0.5],
      ];
  const snaps = [];
  await drag("Start", start.px + 0.005, start.py);
  let error = 0;
  for (const [x, y] of route) {
    await drag("Move", x, y);
    await page.waitForFunction(
      ([x, y]) => {
        const el = document.querySelector(".gripFocus");
        return (
          el &&
          Math.abs(parseFloat(el.style.left) / 100 - x) < 0.001 &&
          Math.abs(parseFloat(el.style.top) / 100 - y) < 0.001
        );
      },
      [x, y],
      { timeout: 1800 },
    );
    const tip = await current();
    error = Math.max(
      error,
      Math.hypot((tip.x - x) * width, (tip.y - y) * height),
    );
    assert(error < 1, JSON.stringify({ x, y, tip, error }));
    if (process.env.SHOTS && (width === 390 || width === 844)) {
      const shot = await page.screenshot({
        clip: { x: 0, y: 0, width, height },
      });
      const w = landscape ? 420 : 260;
      snaps.push({
        input: await sharp(shot).resize(w).png().toBuffer(),
        left: w * (snaps.length % (landscape ? 2 : 4)),
        top:
          Math.round((height * w) / width) *
          Math.floor(snaps.length / (landscape ? 2 : 4)),
      });
    }
  }
  // Pause deliberately to park the page instead of throwing it.
  await page.waitForTimeout(130);
  await drag("End");
  const parked = await current();
  await page.waitForTimeout(300);
  assert.deepEqual(await current(), parked);
  if (snaps.length)
    await sharp({
      create: {
        width: landscape ? 840 : 1040,
        height:
          Math.round((height * (landscape ? 420 : 260)) / width) *
          (landscape ? 3 : 2),
        channels: 3,
        background: "white",
      },
    })
      .composite(snaps)
      .png()
      .toFile("../../work/peel" + width + ".png");
  if (!landscape) {
    assert.equal(parked.p, "50");
    await drag("Start", parked.px, parked.py);
    await drag("Move", 0.47, 0.58);
    await page.waitForTimeout(160);
    assert.equal((await current()).p, "58");
    await drag("Move", 0.44, 0.61);
    await page.locator('[data-sheet="night"]').waitFor({ timeout: 4000 });
    await drag("End");
  }
  assert.equal(await page.evaluate(() => scrollY), 0);
  console.log(
    "PASS",
    width,
    "maximum tip error in CSS pixels",
    error.toFixed(4),
  );
  await page.close();
}
await browser.close();
