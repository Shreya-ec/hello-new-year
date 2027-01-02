import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
const errors = [];
for (const width of [390, 820, 1440]) {
  const page = await browser.newPage({
    viewport: { width, height: width === 820 ? 1024 : 844 },
    hasTouch: width < 1000,
    isMobile: width < 1000,
    reducedMotion: width === 390 ? "reduce" : "no-preference",
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      new URL(r.url()).protocol.startsWith("http") &&
      !r.url().startsWith(base)
    )
      errors.push(r.url());
  });
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const link = (name) => page.getByRole("link", { name, exact: true }).first();
  const click = async (loc) => (width < 1000 ? loc.tap() : loc.click());
  const ready = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
  };
  const turn = async () => {
    await ready();
    await button("Turn the page to the midnight sky").press("Enter");
    await page.locator('[data-sheet="night"]').waitFor();
  };
  await page.goto(base);
  await turn();
  for (const [label, href] of [
    ["Take the Era Quiz", "/play/2027-era/"],
    ["My Bucket List", "/create/bucket-list/"],
    ["Start creating", "/create/vision-board/#template-0"],
    ["Create my Wish Jar", "/play/wish-jar/"],
    ["Bucket List", "/create/bucket-list/"],
    ["Letter to Future Self", "/create/future-self/"],
    ["Greeting Cards", "/create/greeting/"],
    ["Discover your era", "/play/2027-era/"],
    ["Reveal your fortune", "/play/fortune/"],
    ["Party Games", "/play/party-games/"],
  ]) {
    assert.equal(await link(label).getAttribute("href"), href, label);
  }
  for (const [name, path, firstChoice] of [
    ["Take the Era Quiz", "play/2027-era/", "Under a blanket"],
    ["My Bucket List", "create/bucket-list/", "Travel"],
  ]) {
    await click(link(name));
    await page.waitForURL(base + path);
    await button(firstChoice).waitFor();
    await click(button("Back"));
    await page.locator(".book[data-sheet=night]").waitFor();
  }
  await click(link("Vision Board"));
  await page.waitForURL("**/#dream");
  await page.waitForFunction(
    () =>
      Math.abs(document.querySelector("#dream").getBoundingClientRect().top) <
      1,
  );
  assert.equal(await page.locator("#wishing").count(), 0);
  assert.equal(
    await page
      .locator(
        "#celebrate, .book .count, [role=timer], header a[href*=midnight]",
      )
      .count(),
    0,
  );
  assert.equal(await link("Guided Reset").count(), 0);
  assert.equal(await link("Wallpapers & Printables").count(), 0);
  await click(link("All creative tools"));
  await link("Wallpapers & Printables").waitFor();
  await click(link("Guided Reset"));
  await click(button("Tidy your space"));
  await click(button("I did it"));
  await click(button("Finish here"));
  assert.match(await page.locator(".rest").innerText(), /Return five/);
  await page.goto(base);
  await turn();
  await click(link("Vision Board"));
  await click(link("Revisit my year"));
  await click(button("A trip"));
  await click(button("Continue"));
  await click(button("My family"));
  await click(button("Continue"));
  await click(button("Overthinking"));
  await click(button("Reveal recap"));
  await button("Download PNG").waitFor();
  await page.goto(base);
  await turn();
  if (width < 1000) {
    assert.equal(await button("Menu").isVisible(), false);
    await click(button("Privacy & saved work"));
  } else {
    await click(link("Vision Board"));
    await click(button("Saved work"));
  }
  await click(link("Rewind 2026"));
  await click(button("See my recap"));
  assert.match(
    await page.locator("canvas[aria-label*='trip']").getAttribute("aria-label"),
    /A trip/,
  );
  await page.goto(base);
  await turn();
  assert.equal(await page.locator("#traditions a").count(), 1);
  await click(link("Explore all 10 traditions"));
  await click(button("Celebration Ideas"));
  await click(button("Friends & parties"));
  await page.getByRole("heading", { name: "The tiny awards show" }).waitFor();
  await page.goto(base);
  await turn();
  await click(button("Next destination"));
  await page
    .getByRole("heading", { name: "New Year traditions in Colombia" })
    .waitFor();
  await click(button("Previous destination"));
  await page.getByRole("heading", { name: "The Grape Theory" }).waitFor();
  assert.equal(await page.locator("#traditions .stamp").count(), 0);
  await click(link("Explore all 10 traditions"));
  await page.waitForURL("**/explore/#traditions");
  await click(button("Celebration Ideas"));
  await button("Friends & parties").waitFor();
  await page.goto(base + "#play");
  await turn();
  await click(link("Wish Jar"));
  await page.waitForURL("**/#wish-jar");
  const note = page.locator("#jar-sample");
  const original = await note.innerText();
  await click(button("Read another wish"));
  assert.notEqual(await note.innerText(), original);
  await click(link("Create my Wish Jar"));
  await page.waitForURL("**/play/wish-jar/");
  await button("Create my Wish Jar").waitFor();
  await page.goto(base + "#play");
  await turn();
  await click(link("Reveal your fortune"));
  await page.waitForURL("**/play/fortune/");
  await page.close();
  console.log("PASS Wish Jar, Create, saved work, traditions", width);
}
if (process.env.GEOMETRY) {
  const before = JSON.parse(readFileSync(process.env.GEOMETRY));
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
  for (const [size, data] of Object.entries(before)) {
    const [width, height] = size.split("x").map(Number);
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(140);
    const after = await page.evaluate(() => {
      const rect = (s) =>
        document.querySelector(s).getBoundingClientRect().toJSON();
      return {
        paper: rect(".paper"),
        front: rect(".paper .firstPair"),
        back: rect(".nextSheet .lastPair"),
        fold: document.querySelector("#paper-front path").getAttribute("d"),
        flap: document
          .querySelector('[fill="url(#paper-gold)"]')
          .getAttribute("d"),
        title: rect(".paper .printedYear"),
      };
    });
    assert.deepEqual(after, data);
  }
  console.log("PASS original hero geometry", Object.keys(before).length);
}
await browser.close();
assert.deepEqual(errors, []);
