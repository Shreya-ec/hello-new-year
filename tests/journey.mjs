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
  await page.goto(base);
  await ready();
  await button("Turn the page to the midnight sky").press("Enter");
  for (const [label, href] of [
    ["Create my 2027 vision", "/create/vision-board/"],
    ["Create my vision board", "/create/vision-board/"],
    ["Bucket List", "/create/bucket-list/"],
    ["Letter to Future Self", "/create/future-self/"],
    ["Greeting Studio", "/create/greeting/"],
    ["Discover your 2027 era", "/play/2027-era/"],
    ["Reveal your fortune", "/play/fortune/"],
    ["Play with friends", "/play/party-games/"],
    ["Enter Midnight", "/midnight/"],
  ]) {
    assert.equal(await link(label).getAttribute("href"), href, label);
  }
  await click(link("Explore the experience"));
  await page.waitForURL("**/#wishing");
  assert(
    await page
      .locator("#wishing")
      .evaluate((el) => el.getBoundingClientRect().top < 10),
  );
  const welcomes = new Set();
  for (const name of [
    "More adventure",
    "More connection",
    "Personal growth",
    "More creativity",
    "More fun",
    "More balance",
  ]) {
    await click(button(name));
    await page.waitForTimeout(410);
    welcomes.add(await page.locator(".forYou h3").innerText());
    assert.equal(await page.locator(".forYou a").count(), 3);
    assert.equal(await button(name).getAttribute("aria-pressed"), "true");
  }
  assert.equal(welcomes.size, 6);
  await click(link("Try a short reset"));
  await click(button("Space"));
  await click(button("I did it"));
  await click(button("Finish here"));
  assert.match(await page.locator(".rest").innerText(), /Return five/);
  await click(link("HELLO 2027"));
  await ready();
  await click(link("Continue without choosing"));
  await page.waitForURL("**/#stories");
  await click(link("Begin Rewind 2026"));
  await click(button("A trip"));
  await click(button("See my recap"));
  await button("Download PNG").waitFor();
  await page.goto(base);
  await ready();
  await button("Turn the page to the midnight sky").press("Enter");
  await page.locator(".daytime").waitFor();
  if (width < 1000) {
    assert.equal(await button("Menu").isVisible(), false);
    await click(button("Privacy & saved work"));
  } else {
    await click(button("Menu"));
    await click(button("Saved work"));
  }
  await click(link("Rewind 2026"));
  await click(button("See my recap"));
  assert.match(
    await page.locator("canvas[aria-label*='trip']").getAttribute("aria-label"),
    /A trip/,
  );
  await page.goto(base);
  await ready();
  await click(button("More connection"));
  await click(link("Plan a night together"));
  await click(button("Friends & parties"));
  await page.getByRole("heading", { name: "The tiny awards show" }).waitFor();
  await page.goto(base);
  await ready();
  await click(button("More adventure"));
  await click(link("Find a tradition"));
  await page.waitForURL("**/#traditions");
  await page.getByRole("heading", { name: "The Grape Theory" }).waitFor();
  assert.equal(await page.locator("#traditions").count(), 1);
  assert.equal(await page.locator("#traditions li").count(), 3);
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll(".stamp img")].filter(
        (img) => img.complete && img.naturalWidth > 0,
      ).length === 3,
  );
  await click(link("Explore all 10 traditions"));
  await page.waitForURL("**/explore/#traditions");
  await click(button("Celebration Ideas"));
  await button("Friends & parties").waitFor();
  await page.goto(base + "#play");
  await ready();
  await click(link("Reveal your fortune"));
  await page.waitForURL("**/play/fortune/");
  await page.goto(base + "#celebrate");
  await ready();
  await click(link("Enter Midnight"));
  await page.waitForURL("**/midnight/");
  await page.locator("select").waitFor();
  await page.close();
  console.log("PASS wish paths, skip, saved work, traditions", width);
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
