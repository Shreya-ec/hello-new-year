import { expectSharePreview } from "./share-preview.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
for (const [width, height, path] of [
  [320, 568, "#leave-behind"],
  [390, 844, "reflect/leave-it/"],
  [768, 1024, "#leave-behind"],
  [1440, 900, "#leave-behind"],
]) {
  const mobile = width < 1000;
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + path);
  await p.waitForTimeout(500);
  if (path.startsWith("#")) {
    await p.locator(".pageGrip").press("Enter");
    await p.locator("#leave-behind").click();
    await p.waitForURL("**/reflect/leave-it/");
  }
  const root = p.locator(".releaseNote");
  const button = (name) => root.getByRole("button", { name, exact: true });
  const press = async (name) =>
    mobile ? button(name).tap() : button(name).click();
  const entry = root.getByRole("textbox");
  const add = async (value) => {
    await entry.fill(value);
    await press("Add to list");
  };
  const finish = () => press("Let it go");
  const image = root.locator("canvas");
  const read = () => image.getAttribute("aria-label");
  const download = async (name) => {
    const [file] = await Promise.all([p.waitForEvent("download"), press(name)]);
    const bytes = await readFile(await file.path());
    const { width, height, format } = await sharp(bytes).metadata();
    assert.deepEqual([width, height, format], [1080, 1920, "png"]);
    return bytes;
  };
  const fits = async () =>
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  await entry.fill("   ");
  assert(await button("Add to list").isDisabled());
  await add("Doomscrolling");
  await add("  doomscrolling  ");
  assert.equal(await root.getByRole("checkbox").count(), 7);
  await entry.fill("Keeping old receipts");
  await entry.press("Enter");
  await press("Remove Keeping old receipts");
  await root.getByRole("checkbox", { name: "Doomscrolling" }).uncheck();
  await root.getByRole("checkbox").first().check();
  await entry.fill("Skipping breakfast");
  await finish();
  const first = await download("Download PNG");
  assert.match(await read(), /Skipping breakfast/);
  assert.doesNotMatch(await read(), /Doomscrolling|receipts|Unrealistic/);
  await fits();
  await p.evaluate(() => {
    history.replaceState(history.state, "", "?source=test#private");
    navigator.canShare = ({ files }) => files.length === 1;
    navigator.share = async ({ files, text }) => {
      window.lastShare = [files[0].name, files[0].size, files[0].type, text];
    };
  });
  await press("Share story");
  await p.waitForFunction(() => window.lastShare);
  assert.deepEqual(await p.evaluate(() => window.lastShare), [
    "Leaving-it-in-2026.png",
    first.length,
    "image/png",
    "What are you leaving in 2026? https://hellonewyear.pages.dev/reflect/leave-it/",
  ]);
  await p.evaluate(() => (navigator.canShare = () => false));
  await expectSharePreview(p, button("Share story"), first.length);
  await press("Edit list");
  assert(
    await root
      .getByRole("checkbox", { name: "Skipping breakfast" })
      .isChecked(),
  );
  for (const input of await root.getByRole("checkbox").all())
    await input.check();
  for (let i = 0; i < 4; i++) await add("custom" + i + " " + "W".repeat(150));
  await fits();
  await finish();
  await button("Next").waitFor();
  const pages = [];
  while (true) {
    await fits();
    pages.push(await read());
    if (await button("Next").isDisabled()) break;
    await press("Next");
    assert(pages.length < 12);
  }
  assert(pages.length > 1);
  for (let i = 0; i < 4; i++) assert(pages.join(" ").includes("custom" + i));
  await press("Previous");
  assert.equal(await read(), pages.at(-2));
  await press("Let go of another");
  assert.equal(await root.getByRole("checkbox").count(), 6);
  assert.equal(await root.locator("input:checked").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    width,
    "custom list, selected items, editing, PNG, native share mock, fallback, pagination, reset",
  );
  await p.close();
}
await browser.close();
