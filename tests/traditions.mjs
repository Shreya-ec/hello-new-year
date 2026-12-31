import { expectSharePreview } from "./share-preview.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { traditions } from "../lib/traditions.ts";
const b = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
const errors = [];
for (const [width, height, path] of [
  [320, 568, "explore/#traditions"],
  [390, 844, "#traditions"],
  [768, 1024, "#traditions"],
  [1440, 900, "explore/#traditions"],
]) {
  const mobile = width < 1000;
  const page = await b.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + path);
  if (path.startsWith("#")) {
    assert.equal(await page.locator("#traditions").isVisible(), false);
    await page.locator(".pageGrip").press("Enter");
    await page.locator('header[data-reading="traditions"]').waitFor();
    assert.equal(await page.locator("#traditions li").count(), 0);
    assert.equal(await page.locator('a[href*="naturalearthdata"]').count(), 0);
    await page.getByRole("link", { name: "Explore all 10 traditions" }).click();
    await page.waitForURL("**/explore/#traditions");
  }
  const gallery = page.getByRole("region", { name: "New Year traditions" });
  await gallery.waitFor();
  assert.equal(await gallery.count(), 1);
  await page.evaluate(() => document.fonts.ready);
  const countryButtons = gallery
    .getByRole("group", { name: "Choose a country" })
    .getByRole("button");
  assert.equal(await countryButtons.count(), traditions.length);
  assert.equal(await gallery.locator('a[href*="naturalearthdata"]').count(), 0);
  const hanging = await countryButtons.evaluateAll((buttons) =>
    buttons.map((button) => ({
      clip: getComputedStyle(button, "::before").backgroundImage.includes(
        "/traditions/peg.svg",
      ),
      top: button.getBoundingClientRect().top,
    })),
  );
  assert.ok(hanging.every(({ clip }) => clip === width > 740));
  if (width > 740) {
    const middle = hanging[Math.floor(hanging.length / 2)];
    assert.ok(middle.top > hanging[0].top + 15);
    assert.ok(middle.top > hanging.at(-1).top + 15);
  }
  const control = (name) => gallery.getByRole("button", { name, exact: true });
  const next = control("Next destination"),
    prev = control("Previous destination");
  const canvas = gallery.locator("canvas");
  const waitForPosition = async (i) => {
    const t = traditions[i];
    await gallery
      .getByRole("heading", { name: t.title, exact: true })
      .waitFor();
    assert.equal(await gallery.getByRole("article").count(), 1);
    assert.equal(await control(t.country).getAttribute("aria-pressed"), "true");
    assert.equal(
      await gallery.locator("h1").textContent(),
      "New Year traditions in " + t.country,
    );
    const card = gallery.getByRole("article");
    assert.equal(await card.locator("p").first().innerText(), t.story);
    assert.equal(await card.locator("p").count(), 1);
    const source = gallery.getByRole("link", {
      name: t.country + " source, " + t.source,
    });
    assert(await source.isVisible(), "Every tradition has a visible source");
    assert.equal(await source.getAttribute("href"), t.url);
    assert.equal(await source.getAttribute("target"), "_blank");
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  };
  await waitForPosition(0);
  assert.equal(await gallery.locator("article b").count(), 12);
  const globe = () => canvas.evaluate((c) => c.toDataURL());
  const initial = await globe();
  await control("Spain").press("ArrowRight");
  await waitForPosition(1);
  await page.waitForFunction(
    (data) => document.querySelector("canvas").toDataURL() !== data,
    initial,
  );
  await control("Colombia").press("ArrowLeft");
  await waitForPosition(0);
  await control("Spain").press("End");
  await waitForPosition(9);
  await control("Netherlands").press("Home");
  await waitForPosition(0);
  if (width === 390) {
    await canvas.scrollIntoViewIfNeeded();
    const rect = await canvas.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    for (let i = 0; i <= 10; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [
          {
            x: rect.x + rect.width * (0.85 - 0.07 * i),
            y: rect.y + rect.height / 2,
          },
        ],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await waitForPosition(1);
    await prev.tap();
    await waitForPosition(0);
  }
  const exportCard = async (i, label = "Download") => {
    const action = control(label);
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      mobile ? action.tap() : action.click(),
    ]);
    assert.equal(
      file.suggestedFilename(),
      "Hello-2027-" + traditions[i].country + ".png",
    );
    const bytes = await readFile(await file.path());
    const image = sharp(bytes);
    const info = await image.metadata();
    assert.deepEqual(
      [info.width, info.height, info.format],
      [1080, 1920, "png"],
    );
    const background = await image
      .extract({ left: 0, top: 960, width: 1, height: 1 })
      .removeAlpha()
      .raw()
      .toBuffer();
    assert.equal("#" + background.toString("hex"), traditions[i].paper);
    // Both signature lines sit in the clear space above the lower artwork.
    for (const top of [1358, 1410]) {
      const band = await sharp(bytes)
        .extract({ left: 60, top, width: 960, height: 42 })
        .greyscale()
        .raw()
        .toBuffer();
      assert(
        band.some((value) => value < band[0] - 50),
        "Missing signature at " + top,
      );
    }
    if (process.env.STORY_DIR)
      await file.saveAs(process.env.STORY_DIR + "/" + file.suggestedFilename());
    return bytes;
  };
  assert.equal(await control("Download").count(), 1);
  assert.equal(await control("Share story").count(), 1);
  const first = await exportCard(0);
  await page.evaluate(() => {
    navigator.canShare = ({ files }) => files.length === 1;
    navigator.share = async ({ files, text }) => {
      window.sent = [
        text,
        files[0].name,
        files[0].type,
        files[0].size,
        navigator.userActivation.isActive,
      ];
    };
  });
  const share = control("Share story");
  const unexpected = [];
  const onDownload = (d) => unexpected.push(d.suggestedFilename());
  page.on("download", onDownload);
  await share.click();
  await page.waitForFunction(() => window.sent);
  assert.deepEqual(await page.evaluate(() => window.sent), [
    "See how Spain welcomes the New Year. https://hellonewyear.pages.dev/explore/#traditions-spain",
    "Hello-2027-Spain.png",
    "image/png",
    first.length,
    true,
  ]);
  await page.evaluate(() => {
    navigator.share = async () => {
      throw new DOMException("Cancelled", "AbortError");
    };
  });
  await share.click();
  await page.waitForTimeout(120);
  const preview = page.getByRole("dialog", { name: "Share image" });
  assert.equal(await preview.isVisible(), false);
  await page.evaluate(() => {
    navigator.canShare = () => false;
  });
  await expectSharePreview(page, share, first.length);
  await page.evaluate(() => {
    navigator.canShare = () => true;
    navigator.share = async () => {
      throw new DOMException("Unavailable", "NotAllowedError");
    };
  });
  await expectSharePreview(page, share, first.length);
  if (width === 390) {
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          async write([item]) {
            window.copiedSize = (await item.getType("image/png")).size;
          },
        },
      });
    });
    await share.tap();
    await preview.getByRole("button", { name: "Copy image" }).tap();
    await preview.getByText(/Image copied/).waitFor();
    assert.equal(await page.evaluate(() => window.copiedSize), first.length);
    await page.keyboard.press("Escape");
    await preview.waitFor({ state: "hidden" });
  }
  page.off("download", onDownload);
  assert.deepEqual(unexpected, []);
  await page.evaluate(() => {
    navigator.share = async ({ text }) => {
      window.caption = text;
    };
  });
  for (let i = 1; i < traditions.length; i++) {
    if (mobile) await next.tap();
    else await control(traditions[i].country).click();
    await waitForPosition(i);
    if (width === 390) {
      await exportCard(i);
      await share.tap();
      const country = traditions[i].country;
      assert.equal(
        await page.evaluate(() => window.caption),
        "See how " +
          country +
          " welcomes the New Year. https://hellonewyear.pages.dev/explore/#traditions-" +
          country.toLowerCase(),
      );
    }
  }
  await next.click();
  await waitForPosition(0);
  await control("Japan").click();
  await control("Brazil").click();
  await waitForPosition(2);
  await exportCard(2);
  if (path.startsWith("explore")) {
    await page
      .getByRole("button", { name: "Celebration Ideas", exact: true })
      .click();
    await page.getByText("A two-film time capsule").waitFor();
    await page
      .getByRole("button", { name: "World Traditions", exact: true })
      .click();
    await waitForPosition(2);
  }
  console.log("PASS", width, path);
  await page.close();
}
await b.close();
assert.deepEqual(errors, []);
