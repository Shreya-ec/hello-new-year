import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { elders, wishes, hindiWishes } from "../lib/greetings.ts";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const shots = process.env.SHOTS;
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const canvas = page.locator(".greeting canvas");
  const label = () => canvas.getAttribute("aria-label");
  const ready = () =>
    page.locator('.greeting [aria-busy="false"] canvas').waitFor();
  await page.goto(base + "create/greeting/");
  await page
    .getByLabel("For", { exact: true })
    .selectOption({ label: "Parents & Elders" });
  const all = new Set();
  for (let i = 0; i < wishes[elders].length; i++) {
    const [title, body] = wishes[elders][i];
    const [hi, message] = hindiWishes[i];
    await button(title).tap();
    await ready();
    assert((await label()).includes(body));
    all.add(body);
    if (shots)
      await canvas.screenshot({ path: shots + "/english" + i + ".png" });
    await button("हिन्दी").tap();
    await ready();
    assert((await label()).includes(message));
    assert.equal(await button(hi).getAttribute("aria-pressed"), "true");
    await page.waitForFunction(() =>
      document.fonts.check(
        '500 64px "Noto Serif Devanagari Variable"',
        "शुभनववर्ष",
      ),
    );
    all.add(message);
    if (shots) await canvas.screenshot({ path: shots + "/hindi" + i + ".png" });
    await button("English").tap();
  }
  assert.equal(all.size, 12);
  await button("हिन्दी").tap();
  await button("माँ-पापा").tap();
  await page.getByText("Personalise the message").tap();
  await page.getByLabel("Recipient", { exact: true }).fill("प्रिय माँ और पापा");
  await page.getByLabel("Sender", { exact: true }).fill("श्रेया");
  await page.reload();
  await page.evaluate(() => window.scrollTo(0, 0));
  await button("माँ-पापा").waitFor();
  await ready();
  const text = await label();
  assert(
    ["प्रिय माँ और पापा", "श्रेया", hindiWishes[1][1], "शुभ नववर्ष"].every((s) =>
      text.includes(s),
    ),
  );
  for (const width of [320, 360, 390, 430, 768, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      width + " overflow",
    );
    if (shots)
      await page.screenshot({
        path: shots + "/parents" + width + ".png",
        fullPage: true,
      });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button("Download PNG").tap(),
  ]);
  if (shots) await download.saveAs(shots + "/Marigold-Hindi.png");
  const meta = await sharp(await download.path()).metadata();
  assert.deepEqual([meta.width, meta.height, meta.format], [1200, 1500, "png"]);
  await page.evaluate(() => {
    navigator.canShare = () => true;
    navigator.share = async ({ files, text }) => {
      window.caption = text;
      window.shared = files;
    };
  });
  await button("Share").tap();
  await page.waitForFunction(() => window.shared?.length === 1);
  const caption =
    "Create and share your own New Year wish at https://hellonewyear.pages.dev/create/greeting/";
  assert.equal(await page.evaluate(() => window.caption), caption);
  assert(
    await page.evaluate(async () => {
      const img = window.shared[0];
      const blob = await new Promise((r) =>
        document.querySelector(".greeting canvas").toBlob(r),
      );
      const bytes = new Uint8Array(await blob.arrayBuffer()),
        data = new Uint8Array(await img.arrayBuffer());
      return (
        img.type === "image/png" &&
        bytes.length === data.length &&
        bytes.every((byte, i) => byte === data[i])
      );
    }),
  );
  await page.evaluate(() => (navigator.canShare = () => false));
  const downloads = [];
  page.on("download", () => downloads.push(1));
  await button("Share").tap();
  await page.getByRole("dialog", { name: "Share image" }).waitFor();
  assert.equal(await page.locator(".shareCaption").innerText(), caption);
  await button("Close").tap();
  assert.equal(downloads.length, 0);
  await button("English").tap();
  await button("Blessings").tap();
  await ready();
  if (shots) {
    const [lotus] = await Promise.all([
      page.waitForEvent("download"),
      button("Download PNG").tap(),
    ]);
    await lotus.saveAs(shots + "/Lotus-English.png");
  }
  await page.getByText("Personalise the message").tap();
  const custom = "आपको नववर्ष की हार्दिक शुभकामनाएँ।";
  await page.locator(".greeting textarea").fill(custom);
  await button("हिन्दी").tap();
  assert((await label()).includes(custom));
  await button("आशीर्वाद").tap();
  await button("Restore my message").tap();
  assert((await label()).includes(custom));
  assert.deepEqual(errors, []);
  console.log(
    "PASS 12 English and Hindi cards, names after reload, mobile layout, PNG export, simulated image sharing and manual fallback",
  );
} finally {
  await browser.close();
}
