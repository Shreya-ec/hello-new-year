import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
  hasTouch: true,
  isMobile: true,
});
const base = process.env.BASE || "http://127.0.0.1:3177/";
const sizes = [
  [320, 568],
  [568, 320],
  [390, 844],
  [844, 390],
  [600, 960],
  [768, 1024],
  [1024, 768],
  [820, 1180],
  [1180, 820],
  [1024, 1366],
  [1366, 1024],
];
const menu = page.getByRole("button", { name: "Menu", exact: true });
async function resize(width, height) {
  await page.setViewportSize({ width, height });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    width,
  );
}
await page.goto(base);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(450);
for (const [width, height] of sizes) {
  await resize(width, height);
  const result = await page.evaluate(() => {
    const rect = (selector) =>
      document.querySelector(selector).getBoundingClientRect();
    const front = rect(".paper .printedYear");
    const tip = document.querySelector(".gripFocus");
    const x = (parseFloat(tip.style.left) * innerWidth) / 100;
    const y = (parseFloat(tip.style.top) * innerHeight) / 100;
    return {
      centered:
        front.left >= 0 && Math.abs(front.left + front.right - innerWidth) < 2,
      corner:
        x > 0.7 * innerWidth &&
        y < 0.3 * innerHeight &&
        Math.abs(innerWidth - x - y) < 1,
      canTap: !!document.elementFromPoint(x, y)?.closest(".pageGrip"),
      hidden:
        rect(".coverNav").width === 0 &&
        getComputedStyle(document.querySelector(".heroCopy")).visibility ===
          "hidden",
    };
  });
  assert(
    Object.values(result).every(Boolean),
    JSON.stringify({ width, height, result }),
  );
}
const grip = page.locator(".pageGrip");
for (let i = 0; i < 5; i++) await grip.press("ArrowLeft");
for (const [width, height] of sizes) {
  await resize(width, height);
  assert.equal(await page.locator(".book").getAttribute("data-progress"), "50");
}
await grip.press("ArrowLeft");
await page.locator(".daytime").waitFor();
for (const [width, height] of sizes) {
  await resize(width, height);
  const layout = await page.evaluate(() => {
    const rect = (sel) =>
      document.querySelector(".centered " + sel).getBoundingClientRect();
    const year = rect(".printedYear"),
      actions = rect(".actions"),
      title = rect(".heroCopy > h2"),
      count = rect(".count"),
      salute = rect(".salute");
    return {
      centered:
        Math.abs(year.x + year.width / 2 - innerWidth / 2) < 1 &&
        Math.abs(year.y + year.height / 2 - innerHeight / 2) < 1,
      room:
        count.bottom < salute.top &&
        actions.top >= title.bottom &&
        actions.bottom <= innerHeight,
      reachable: [...document.querySelectorAll(".centered .actions a")].every(
        (link) => {
          const r = link.getBoundingClientRect();
          return (
            document
              .elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
              ?.closest("a") === link
          );
        },
      ),
    };
  });
  assert(
    Object.values(layout).every(Boolean),
    JSON.stringify({ width, height, layout }),
  );
  assert.equal(await menu.isVisible(), false);
  assert(await page.getByRole("button", { name: "Ambient sound" }).isVisible());
  const returnButton = await page.locator(".daytime").boundingBox();
  assert(
    returnButton.y + returnButton.height <= height && returnButton.x >= 0,
    JSON.stringify({ width, height, returnButton }),
  );
}
await page.goto(base + "create/vision-board/");
await page.getByRole("button", { name: "Soft Life" }).click();
for (const [width, height] of sizes.filter(([w]) => w < 761)) {
  await resize(width, height);
  await menu.tap();
  const nav = await page.locator("nav").boundingBox();
  assert(
    nav &&
      nav.y + nav.height <= height + 1 &&
      nav.x >= 0 &&
      nav.x + nav.width <= width + 1,
  );
  await menu.tap();
}
await page.getByRole("button", { name: "Design", exact: true }).click();
const format = page.getByRole("combobox", { name: "Canvas size" });
await page.locator("fieldset:enabled").waitFor();
for (const [width, height] of sizes) {
  await resize(width, height);
  for (let i = 0; i < 4; i++) {
    await format.selectOption(String(i));
    const fits = await page.locator("canvas").evaluate((canvas) => {
      const frame = canvas.parentElement.getBoundingClientRect(),
        surface = canvas.getBoundingClientRect();
      return (
        Math.abs(surface.width - frame.width) < 1 &&
        Math.abs(surface.height - frame.height) < 1 &&
        Math.abs(
          surface.width / surface.height - canvas.width / canvas.height,
        ) < 0.01
      );
    });
    assert(fits, JSON.stringify({ width, height, i }));
  }
}
await browser.close();
console.log(
  "PASS rotation, menu bounds, paused fold, night return, four canvas formats",
);
