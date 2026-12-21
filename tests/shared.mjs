import { chromium } from "playwright-core";
import { globSync } from "node:fs";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:3177/";
const paths = globSync("app/**/page.tsx").map((p) => "/" + p.slice(4, -8));
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  reducedMotion: "reduce",
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});
p.setDefaultTimeout(7000);
const button = (name) => p.getByRole("button", { name, exact: true });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const snap = async (name) => {
  if (process.env.D)
    await p.screenshot({ path: process.env.D + "/" + name + ".png" });
};
try {
  for (const path of paths) {
    await p.goto(new URL(path, base).href);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(160);
    const links = await p
      .locator("a[href]")
      .evaluateAll((links) =>
        links
          .filter((l) => l.origin === location.origin)
          .map((l) => l.pathname),
      );
    for (const link of links)
      assert(
        paths.includes(link.endsWith("/") ? link : link + "/"),
        path + " links to " + link,
      );
    if (path === "/") continue;
    for (const width of [390, 820, 1366, 1920]) {
      await p.setViewportSize({
        width,
        height: width === 390 ? 844 : width === 1366 ? 768 : 1080,
      });
      const small = await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            "header a,header button,footer a,footer button,main a,main button,main input,main select",
          ),
        )
          .filter((el) => {
            if (
              el.closest("[inert]") ||
              getComputedStyle(el).visibility === "hidden"
            )
              return false;
            const rect = (
              el.type === "checkbox" ? (el.closest("label") ?? el) : el
            ).getBoundingClientRect();
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              (rect.width < 40 || rect.height < 40)
            );
          })
          .map((e) =>
            (e.getAttribute("aria-label") || e.textContent || e.tagName).trim(),
          ),
      );
      if (small.length) errors.push([path, width, small]);
    }
  }
  console.log(
    "Checked local link targets and interactive bounds on all routes",
    JSON.stringify(errors),
  );
  for (const path of ["play/fortune/", "create/greeting/"]) {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(base + path);
    await button("Menu").tap();
    const nav = p.locator("#main-nav");
    await nav.waitFor();
    assert.equal(await nav.locator("a:focus").count(), 1);
    await snap(path.split("/")[0] + "-menu");
    await p.keyboard.press("Escape");
    assert(
      await button("Menu").evaluate((el) => el === document.activeElement),
    );
    await button("Privacy & saved work").tap();
    const dialog = p.getByRole("dialog");
    await dialog.waitFor();
    await snap(path.split("/")[0] + "-dialog");
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const violations = await p.evaluate(async () =>
      (
        await window.axe.run({
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
        })
      ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    );
    if (violations.length) errors.push(violations);
    await button("Clear all work").click();
    assert(
      await button("Cancel").evaluate((el) => el === document.activeElement),
    );
    await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await button("Back to top").tap();
    await p.waitForFunction(() => scrollY === 0);
    await p.locator("header .brand").click();
    await p.waitForURL(base);
  }
  console.log(
    "Checked keyboard navigation, dialog focus, Escape, back to top and home",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
