import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
const shots = process.env.SHOTS;
const p = await browser.newPage({
  viewport: { width: 1370, height: 900 },
  reducedMotion: "reduce",
  hasTouch: true,
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
p.setDefaultTimeout(9000);
const button = (name) => p.getByRole("button", { name, exact: true });
const picker = p.getByRole("combobox", {
  name: "Theme & palette",
  exact: true,
});
const canvas = p.locator("canvas");
const choose = async (name) => {
  await picker.selectOption({ label: name });
  assert.equal(await picker.locator("option:checked").textContent(), name);
  await p.waitForFunction(
    () =>
      !Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent.trim() === "Download PNG",
      ).disabled,
  );
};
async function capture(name) {
  if (shots)
    await sharp(await p.screenshot({ fullPage: true }))
      .resize({ width: Math.min(1040, p.viewportSize().width) })
      .toFile(shots + "/" + name + ".png");
}
try {
  await p.goto(base + "create/greeting/");
  await picker.waitFor();
  assert.equal(await picker.count(), 1);
  assert.equal(
    await p.locator(".greeting button[aria-label$=' theme']").count(),
    0,
  );
  assert.equal(await p.locator(".greeting fieldset img").count(), 0);
  await p.evaluate(() => document.fonts.ready);
  await capture("desktop");
  const names = await picker.locator("option").allTextContents();
  assert.equal(names.length, 14);
  const files = [];
  for (const name of names) {
    // Space out the automated downloads so the browser can process each file.
    if (files.length) await p.waitForTimeout(250);
    await choose(name);
    const [download] = await Promise.all([
      p.waitForEvent("download", { timeout: 16000 }),
      button("Download PNG").click({ timeout: 7000 }),
    ]);
    const output = await readFile(await download.path());
    const meta = await sharp(output).metadata();
    assert.deepEqual([meta.width, meta.height], [1200, 1500]);
    assert(!files.some((f) => f.equals(output)), name);
    files.push(output);
  }
  console.log("PASS 14 unique 1200 x 1500 PNG downloads");
  if (shots) {
    const parts = await Promise.all(
      files.map(async (f, i) => ({
        input: await sharp(f).resize(300).png().toBuffer(),
        top: Math.floor(i / 4) * 385 + 5,
        left: (i % 4) * 310 + 5,
      })),
    );
    await sharp({
      create: {
        width: 1240,
        height: Math.ceil(names.length / 4) * 385,
        channels: 3,
        background: "#f1eeec",
      },
    })
      .composite(parts)
      .png()
      .toFile(shots + "/gallery.png");
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await choose("Moss & Gold");
  await p.locator(".toast").waitFor({ state: "hidden" });
  await capture("phone");
  await button("View card").tap();
  const large = p
    .getByRole("dialog", { name: "Card preview" })
    .locator("canvas");
  await large.waitFor();
  assert(
    await large.evaluate((el) => {
      const original = document.querySelector(".greeting canvas");
      return (
        el.clientWidth > original.clientWidth &&
        el.toDataURL() === original.toDataURL()
      );
    }),
  );
  await button("Close card preview").tap();
  await large.waitFor({ state: "hidden" });
  await p.getByText("Personalise the message").click();
  await p.getByLabel("Recipient", { exact: true }).fill("Riya");
  await p.getByLabel("Sender", { exact: true }).fill("Shreya");
  const message =
    "May 2027 bring you every sunrise you’ve been dreaming of, a place to put down roots and more time to make things that feel like you. "
      .repeat(3)
      .slice(0, 300);
  await p.locator("textarea").fill(message);
  await p.getByText("Style the card").click();
  const field = (name) => p.getByRole("combobox", { name, exact: true });
  await field("Theme & palette").selectOption({ label: "Disco" });
  await button("Photograph").tap();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const box = await canvas.boundingBox();
    const control = await button("Photograph").boundingBox();
    assert(
      box.y >= 0 &&
        box.y + box.height <= control.y &&
        control.y + control.height <= height,
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.reload();
  await p.waitForFunction(
    () =>
      document.querySelector('select[aria-label="Theme & palette"]')
        ?.selectedOptions[0]?.textContent === "Disco",
  );
  const label = await canvas.getAttribute("aria-label");
  assert(
    label.includes(message) &&
      label.includes("Riya") &&
      label.includes("Shreya"),
  );
  await p.getByText("Style the card").click();
  assert.equal(await field("Illustration").inputValue(), "7");
  await field("Illustration").selectOption({ label: "Daisies" });
  assert.equal(await field("Illustration").inputValue(), "3");
  await field("Illustration").selectOption({ label: "Theme artwork" });
  for (const name of names) {
    // Space out the automated downloads so the browser can process each file.
    if (files.length) await p.waitForTimeout(250);
    await choose(name);
    if (names.indexOf(name) >= 4)
      assert.equal(await field("Illustration").inputValue(), "7");
    if (shots) await canvas.screenshot({ path: shots + "/" + name + ".png" });
  }
  await p.evaluate(() => {
    navigator.canShare = () => true;
    navigator.share = async ({ files }) => {
      window.shared = [files.length, files[0].type, files[0].size];
    };
  });
  await button("Share").click();
  await p.waitForFunction(() => window.shared);
  const [n, mime, size] = await p.evaluate(() => window.shared);
  assert.equal(n, 1);
  assert.equal(mime, "image/png");
  assert(size > 10000);
  for (const width of [280, 320, 375, 390, 768, 820, 1024, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      width + " overflow",
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS saved custom message, recipient, sender, paired artwork, photo backgrounds, native sharing mock and narrow viewports",
  );
} finally {
  await browser.close();
}
