import { chromium } from "playwright-core";
import { globSync } from "node:fs";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:3177/";
const routes = globSync("app/**/page.tsx").map((s) => s.slice(4, -8));
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 250));
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
});
for (const path of routes) {
  const res = await page.goto(base + path, { waitUntil: "load" });
  assert.equal(res.status(), 200);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const results = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    });
    return violations.map((v) => [
      v.id,
      v.nodes.map((n) => n.target.join()).slice(0, 4),
    ]);
  });
  if (results.length) errors.push({ path, results });
  const sizes = [
    [280, 653],
    [320, 568],
    [360, 800],
    [390, 844],
    [430, 932],
    [520, 340],
    [568, 320],
    [600, 960],
    [667, 375],
    [740, 360],
    [768, 1024],
    [780, 780],
    [781, 750],
    [820, 1180],
    [844, 390],
    [912, 1368],
    [960, 768],
    [961, 768],
    [1024, 768],
    [1024, 1366],
    [1180, 820],
    [1366, 768],
    [1920, 1080],
  ];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const overflow = await page.evaluate(() => {
      const size = document.documentElement.scrollWidth;
      return size > innerWidth
        ? Array.from(document.querySelectorAll("body *"))
            .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
            .map((e) => e.tagName + "." + e.className)
            .slice(0, 6)
        : null;
    });
    if (overflow) errors.push({ path, width, overflow });
  }
  await page.setViewportSize({ width: 1366, height: 800 });
  console.log(path || "/", await page.title());
}
console.log(routes.length + " routes at 23 viewport sizes");
await browser.close();
assert.deepEqual(errors, []);
