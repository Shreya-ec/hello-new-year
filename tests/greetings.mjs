import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { wishes } from "../lib/greetings.ts";
const base = process.env.BASE || "http://127.0.0.1:3177/";
const b = await chromium.launch({ channel: "chrome" });
const errors = [];
for (const width of [390, 1440]) {
  const p = await b.newPage({
    viewport: { width, height: 850 },
    hasTouch: width === 390,
    isMobile: width === 390,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(base);
  await p.locator(".pageGrip").press("Enter");
  await p.waitForTimeout(500);
  if (width === 390) await btn("More ways to reflect").tap();
  await p.locator("#leave-behind").click();
  await p.waitForURL("**/reflect/leave-it/");
  const section = p.locator(".releaseNote");
  const checks = section.getByRole("checkbox");
  assert.equal(await checks.count(), 6);
  assert(await btn("Let it go").isDisabled());
  if (width === 390) {
    await checks.first().tap();
    assert(await checks.first().isChecked());
    await section.locator("label span").first().tap();
    assert(!(await checks.first().isChecked()));
  }
  await checks.first().press("Space");
  assert(await checks.first().isChecked());
  await checks.first().press("Space");
  assert(!(await checks.first().isChecked()));
  for (const check of await checks.all()) await check.check();
  await checks.first().uncheck();
  await btn("Let it go").click();
  await section.getByText(/5 things left/).waitFor();
  await btn("Let go of another").click();
  assert.equal(await section.locator("input:checked").count(), 0);
  await checks.last().check();
  await p.reload();
  assert.equal(await section.locator("input:checked").count(), 0);
  await p.goto(base);
  await p.locator(".pageGrip").press("Enter");
  if (width === 390) await btn("Cards, letters & more").tap();
  await p.getByRole("link", { name: "Greeting Cards", exact: true }).click();
  await p.waitForURL("**/create/greeting/");
  if (width === 390) {
    await btn("Menu").click();
    await p.getByRole("link", { name: "Play", exact: true }).waitFor();
    await btn("Menu").click();
  }
  const canvas = p.locator("canvas");
  const text = () => canvas.getAttribute("aria-label");
  assert.match(
    await text(),
    /vitamin C.*Cash.*Confidence.*Celebrations.*Career success.*Cute destinations/s,
  );
  const messages = new Set();
  for (let i = 0; i < wishes.length; i++) {
    await p.getByLabel("For", { exact: true }).selectOption(String(i));
    for (const [title, body] of wishes[i]) {
      await btn(title).click();
      assert.equal(await btn(title).getAttribute("aria-pressed"), "true");
      assert((await text()).includes(body));
      messages.add(body);
      if (i === 4) {
        const [d] = await Promise.all([
          p.waitForEvent("download"),
          btn("Download PNG").click(),
        ]);
        const meta = await sharp(await readFile(await d.path())).metadata();
        assert.deepEqual([meta.width, meta.height], [1200, 1500]);
      }
    }
  }
  assert.equal(messages.size, 36);
  const before = await text();
  await btn("Surprise me").click();
  assert.notEqual(await text(), before);
  await p.getByText("Personalise the message").click();
  await p.locator("textarea").fill("Keep my own words");
  await p
    .getByLabel("For", { exact: true })
    .selectOption({ label: "Everyone" });
  await btn("Vitamin C").click();
  await btn("Restore my message").click();
  assert.match(await text(), /Keep my own words/);
  await p.reload();
  await p.waitForFunction(() =>
    document.querySelector("canvas")?.ariaLabel?.includes("Keep my own words"),
  );
  await p.close();
  console.log(
    "PASS",
    width,
    "six reflections, 36 wishes, six exports, shuffle and saved draft",
  );
}
assert.deepEqual(errors, []);
await b.close();
