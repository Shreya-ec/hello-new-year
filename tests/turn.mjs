import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
const errors = [];
for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [820, 980],
  [320, 568],
  [568, 320],
  [844, 390],
  [1024, 768],
  [1280, 720],
]) {
  if (
    process.env.WIDTHS &&
    !process.env.WIDTHS.split(",").includes(String(width))
  )
    continue;
  const touch = width <= 1024;
  const desktop = !touch;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto(base);
  console.log(width, res.status());
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const snap = async (label) => {
    if (process.env.SHOTS)
      await sharp(await page.screenshot())
        .resize({ width: Math.min(width, 980) })
        .png()
        .toFile("../../work/turn-" + width + "-" + label + ".png");
  };
  const yearPosition = () =>
    page.evaluate(() => {
      const pair = (selector) => {
        const el = document.querySelector(selector);
        const { x, y, height } = el.getBoundingClientRect();
        const { fontSize, fontFamily, fontWeight, lineHeight } =
          getComputedStyle(el);
        return { x, y, height, fontSize, fontFamily, fontWeight, lineHeight };
      };
      return {
        front: pair(".paper .firstPair"),
        back: pair(".nextSheet .lastPair"),
      };
    });
  assert.equal(await page.locator(".paper .lastPair").count(), desktop ? 0 : 1);
  assert.equal(await page.locator(".nextSheet .lastPair").textContent(), "27");
  assert.equal(
    await page.getByRole("heading", { level: 1 }).textContent(),
    desktop ? "Hello 2027" : "Goodbye 2026",
  );
  const assertJoined = async (sheet, year) => {
    const [text, gap, baseline, centerX, centerY] = await page
      .locator(sheet + " .printedYear")
      .evaluate((heading) => {
        const [first, last] = heading.querySelectorAll("b");
        const left = first.getBoundingClientRect();
        const right = last.getBoundingClientRect();
        return [
          first.textContent + last.textContent,
          right.left - left.right,
          right.bottom - left.bottom,
          (right.right + left.left) / 2 - innerWidth / 2,
          (left.top + left.bottom) / 2 -
            innerHeight / 2 -
            (heading.closest(".paper") ? left.height * 0.2 : 0),
        ];
      });
    assert.equal(text, year);
    assert(Math.abs(gap) < 1, year + " has a gap of " + gap + "px");
    assert.equal(baseline, 0);
    assert(
      Math.abs(centerX) < 1 && Math.abs(centerY) < 1,
      JSON.stringify({ width, height, year, centerX, centerY }),
    );
    assert.equal(
      await page.locator(sheet + " .heroCopy > h2").isVisible(),
      year === "2027",
    );
    const showsLead = year === "2027" && Math.max(width, height) > 690;
    if (showsLead && touch) {
      const lead = page.locator(sheet + " .heroLead");
      assert.equal(
        await lead.evaluate((el) => getComputedStyle(el).animationDelay),
        "0.32s",
      );
      await lead.waitFor({ state: "visible", timeout: 2000 });
    }
    assert.equal(
      await page.locator(sheet + " .heroCopy > p").isVisible(),
      showsLead,
    );
  };
  const start = await yearPosition();
  assert.equal(await page.locator(".paper .heroCopy > h2").count(), 0);
  assert.equal(
    await page.locator(".nextSheet .heroCopy > h2").textContent(),
    "A new year. A thousand possibilities.",
  );
  assert.equal(
    await page.locator(".nextSheet .heroLead").textContent(),
    "Your little corner of the internet to dream, reflect and celebrate.",
  );
  const checkCover = async (previous = false) => {
    assert.equal(await page.locator(".coverNav").isVisible(), false);
    assert.equal(await page.locator(".nextSheet .heroCopy").isVisible(), false);
    assert.equal(await page.locator(".nextSheet .salute").isVisible(), touch);
    assert.equal(
      await page
        .locator(".paper .btn, .paper .count, .tree, .dust, .turnHint")
        .count(),
      0,
    );
    assert.equal(
      await page
        .locator(".paper")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(255, 255, 255)",
    );
    if (desktop && !previous) {
      assert.equal(await page.locator(".paper .lastPair").count(), 0);
      assert.equal(await page.locator(".paper .firstPair").textContent(), "20");
      const { front, back } = await yearPosition();
      assert.deepEqual({ ...front, x: 0 }, { ...back, x: 0 });
      assert(front.x < width * 0.43 && back.x > width * 0.55);
    } else await assertJoined(".paper", "2026");
  };
  await checkCover();
  await snap("start");
  const book = page.locator(".book");

  const box = await book.boundingBox();
  const cdp = await page.context().newCDPSession(page);
  async function input(type, x, y) {
    x = width * x;
    y = box.y + box.height * y;
    if (touch)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touch" + type,
        touchPoints: type === "End" ? [] : [{ x, y }],
      });
    else if (type === "Start") {
      await page.mouse.move(x, y);
      await page.mouse.down();
    } else if (type === "Move") await page.mouse.move(x, y, { steps: 12 });
    else await page.mouse.up();
    await page.waitForTimeout(100);
  }
  const progress = async () => Number(await book.getAttribute("data-progress"));
  // Wait for the rendered sheet, including when parallel Chrome instances throttle frames.
  const settled = async (value) => {
    await page.waitForFunction(
      (expected) => {
        const book = document.querySelector(".book");
        return (
          // Progress rounds to -100 a few frames before the reverse turn unlocks.
          (expected !== -100 ||
            book.style.getPropertyValue("--spread") === "0") &&
          Number(book.dataset.progress) === expected &&
          (expected === 100
            ? book.dataset.sheet === "night"
            : book.dataset.sheet === (expected === -100 ? "previous" : "day"))
        );
      },
      value,
      { timeout: 4000 },
    );
    assert.equal(await progress(), value);
  };
  const tip = await page.locator(".gripFocus").evaluate((node) => ({
    x: parseFloat(node.style.left) / 100,
    y: parseFloat(node.style.top) / 100,
  }));
  await input("Start", tip.x + 0.015, tip.y);
  await input("Move", 0.98, tip.y);
  await input("End", 0.98, tip.y);
  await settled(desktop ? -100 : 0);
  await checkCover(true);
  assert.equal(await page.locator(".paper .lastPair").textContent(), "26");
  await assertJoined(".paper", "2026");
  await snap("previous");
  const reset = async () => {
    await page.locator(".pageGrip").press("Home");
    await settled(0);
    assert.deepEqual(await yearPosition(), start);
    await checkCover();
  };
  await reset();
  const fromX = desktop ? 0.86 : tip.x,
    fromY = desktop ? 0.42 : tip.y;
  await input("Start", fromX, fromY);
  await input("Move", 0.68, fromY + 0.05);
  assert.deepEqual(await yearPosition(), start);
  await input("Move", 0.5, fromY + 0.1);
  await input("End", 0.5, fromY + 0.1);
  await page.waitForTimeout(300);
  console.log("half", await progress());
  assert.deepEqual(await yearPosition(), start);
  await checkCover();
  if (desktop) {
    const gap = await page
      .locator(".night .printedYear")
      .evaluate(
        (h) =>
          h.lastElementChild.getBoundingClientRect().left -
          h.querySelector(".firstPair").getBoundingClientRect().right,
      );
    assert(Math.abs(gap) < 1);
  }
  await snap("half");
  assert.equal(await progress(), 50);
  await input("Start", 0.51, fromY + 0.1);
  await input("Move", 0.385, fromY + 0.1);
  await settled(100);
  await assertJoined(".nextSheet", "2027");
  await page.waitForTimeout(380);
  await snap("full");
  assert.equal(await progress(), 100);
  await input("End", 0.385, fromY + 0.1);
  const bar = page.locator(".coverNav");
  assert.equal(await bar.isVisible(), false);
  // Use free scrolling to stop 30px before the header boundary. Normal
  // motion snaps to the next chapter and is covered by chapter-scroll.mjs.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const scrollPastHero = (remaining) =>
    page.evaluate(async (remaining) => {
      const bottom = document
        .querySelector(".book")
        .getBoundingClientRect().bottom;
      window.scrollBy({ top: bottom - remaining, behavior: "instant" });
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    }, remaining);
  await scrollPastHero(30);
  assert.equal(await bar.isVisible(), false);
  assert(await bar.evaluate((el) => el.inert));
  await scrollPastHero(0);
  await page.locator('header[data-reading="stories"]').waitFor();
  await page.waitForFunction(() => {
    const bar = document.querySelector(".coverNav");
    return bar.getBoundingClientRect().top === 0 && !bar.inert;
  });
  assert(await page.getByRole("button", { name: "Ambient sound" }).isVisible());
  assert.equal(await page.locator("nav a").count(), 5);
  await scrollPastHero(30);
  await bar.waitFor({ state: "hidden" });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const freshCover = async () => {
    await page.reload();
    await page.locator('.book:not([data-cover="initial"])').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await settled(0);
  };
  assert.equal(
    await page.locator(".daytime, .returnGrip, .pageGrip").count(),
    0,
  );
  await input("Start", 0.5, 0.5);
  await input("End", 0.5, 0.5);
  assert.equal(await book.getAttribute("data-sheet"), "night");
  await freshCover();
  const trigger = page.getByRole("button", {
    name: "Turn the page to the midnight sky",
  });
  await trigger.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  assert.equal(await progress(), 50);
  await page.keyboard.press("ArrowRight");
  assert.equal(await progress(), 40);
  await page.keyboard.press("Home");
  await settled(0);
  if (!touch) {
    await input("Start", 0.98, 0.78);
    await input("Move", 0.41, 0.7);
    await input("End", 0.41, 0.7);
    await page.waitForTimeout(380);
    assert.equal(await progress(), 59);
    await input("Start", 0.41, 0.7);
    await input("Move", 0.4, 0.7);
    await input("Move", 0.75, 0.7);
    await input("End", 0.75, 0.7);
    await settled(100);
  }
  if (touch) {
    const [x, y] = await page
      .locator(".gripFocus")
      .evaluate((node) => [
        parseFloat(node.style.left) / 100,
        parseFloat(node.style.top) / 100,
      ]);
    await input("Start", x + 0.02, y);
    await input("Move", 0.12, 0.78);
    await input("End", 0.12, 0.78);
    await settled(100);
  }
  assert.equal(
    await page.getByRole("heading", { level: 1 }).textContent(),
    "Hello 2027",
  );
  await input("Start", 0.98, 0.86);
  await input("Move", 0.98, 0.2);
  await input("End", 0.98, 0.2);
  assert.equal(await book.getAttribute("data-sheet"), "night");
  await freshCover();
  await input("Start", 0.95, 0.24);
  await input("Move", 0.95, 0.5);
  await input("End", 0.95, 0.5);
  assert.equal(await progress(), 50);
  assert.deepEqual(await yearPosition(), start);
  await input("Start", 0.95, 0.5);
  await input("Move", 0.95, 0.08);
  await input("End", 0.95, 0.08);
  assert.equal(await progress(), 8);
  await input("Start", 0.95, 0.24);
  await input("Move", 0.95, 0.86);
  await input("End", 0.95, 0.86);
  await settled(100);
  // Swiping up over the year scrolls the homepage instead of closing the cover.
  await input("Start", 0.5, 0.5);
  for (const y of [0.44, 0.35, 0.24, 0.1]) await input("Move", 0.5, y);
  await input("End", 0.5, 0.1);
  if (touch) assert(await page.evaluate(() => window.scrollY > 0));
  assert.equal(await book.getAttribute("data-sheet"), "night");
  assert.equal(await progress(), 100);
  console.log("PASS cover, partial peel, one-way turn and scroll", width);
  await page.close();
}
await browser.close();
assert.deepEqual(errors, []);
