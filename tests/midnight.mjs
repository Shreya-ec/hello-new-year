import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  timezoneId: "America/New_York",
  reducedMotion: "reduce",
});
const base = process.env.BASE || "http://127.0.0.1:3177/";
const button = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const ready = () => page.waitForTimeout(500);
await page.clock.setFixedTime(new Date("2026-12-31T18:29:58Z"));
await page.goto(base);
await ready();
await button("Turn the page to the midnight sky").press("Enter");
await click("Drag up for 2026");
await page.locator('[data-sheet="day"]').waitFor();
assert.equal(await button("Menu").isVisible(), false);
await button("Turn the page to the midnight sky").press("Enter");
await button("Ambient sound").waitFor();
assert.equal(await button("Menu").isVisible(), false);
await page.getByRole("link", { name: "Greeting Studio" }).click();
await page.waitForURL("**/create/greeting/");
await ready();
await click("Menu");
await page.getByRole("link", { name: "Reflect", exact: true }).click();
await page.waitForURL("**/reflect/");
await page.getByRole("link", { name: "Midnight", exact: true }).click();
await page.waitForURL("**/midnight/");
await ready();
const sparkles = button("Animated stars");
assert.equal(await sparkles.getAttribute("aria-pressed"), "false");
assert.equal(await sparkles.locator("svg").getAttribute("fill"), "none");
assert.equal(
  await button("Ambient sound").getAttribute("aria-pressed"),
  "false",
);
await click("Ambient sound");
assert.equal(
  await button("Ambient sound").getAttribute("aria-pressed"),
  "true",
);
await sparkles.click();
assert.equal(await sparkles.getAttribute("aria-pressed"), "true");
assert.equal(
  await sparkles.locator("svg").getAttribute("fill"),
  "currentColor",
);
const stars = await page.locator(".starlight b").count();
assert(stars > 0 && stars <= 20);
assert.equal(
  await page
    .locator(".starlight b")
    .first()
    .evaluate((el) => getComputedStyle(el).animationName),
  "none",
);
const city = page.locator("select");
await city.selectOption({ label: "Mumbai" });
await page.waitForFunction(() =>
  document
    .querySelector(".digits")
    ?.lastElementChild.textContent.startsWith("02"),
);
const selectedCity = await city.inputValue();
await sparkles.press("Space");
assert.equal(await page.locator(".starlight").count(), 0);
assert.equal(await city.inputValue(), selectedCity);
assert.equal(
  await button("Ambient sound").getAttribute("aria-pressed"),
  "true",
);
await page.clock.setFixedTime(new Date("2026-12-31T18:29:59Z"));
await page.waitForFunction(() =>
  document
    .querySelector(".digits")
    ?.lastElementChild.textContent.startsWith("01"),
);
await click("Ambient sound");
await sparkles.click();
assert.equal(
  await button("Ambient sound").getAttribute("aria-pressed"),
  "false",
);
await page.clock.setFixedTime(new Date("2026-12-31T18:30:00Z"));
await page.getByText("Happy New Year!").waitFor();
assert.equal(await page.locator(".celebrate").count(), 1);
await city.selectOption({ label: "New York" });
await page.locator(".digits").waitFor();
await city.selectOption({ label: "Sydney" });
await page.getByText("Happy New Year!").waitFor();
await click("Make a wish");
await page.locator("textarea").fill("Good times");
await click("Add a wish");
await click("Close");
await click("Celebration card");
const [download] = await Promise.all([
  page.waitForEvent("download"),
  click("Download PNG"),
]);
assert.equal(await download.failure(), null);
await click("Close");
await page.goto(base + "play/wish-jar/");
await click("Open a random wish");
assert.match(
  await page.locator("canvas").getAttribute("aria-label"),
  /Good times/,
);
await click("Privacy & saved work");
await click("Cancel");
await click("Privacy & saved work");
await click("Clear all work");
await click("Permanently clear");
await page.waitForLoadState("load");
await page.getByText("Your first wish goes here").waitFor();
await page.clock.setFixedTime(new Date("2027-01-01T04:59:59.650Z"));
await page.goto(base);
await ready();
assert.deepEqual(
  await page.locator(".digits div:last-child").allTextContents(),
  ["01Seconds", "01Seconds"],
);
await page.clock.setFixedTime(new Date("2027-01-01T05:00:00Z"));
await ready();
await button("Turn the page to the midnight sky").press("Enter");
await page.locator(".nextSheet").getByText("Happy New Year!").waitFor();
await browser.close();
console.log(
  "PASS mobile navigation, sound, motion, midnight boundaries, wish, card and clear",
);
