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
await page.locator('[data-sheet="night"]').waitFor();
assert.equal(await button("Drag up for 2026").count(), 0);
await page.getByRole("link", { name: "Let’s begin" }).click();
await button("Ambient sound").waitFor();
await button("Menu").waitFor();
assert.equal(await page.locator("#main-nav").isVisible(), false);
await page.getByRole("link", { name: "Greeting Cards" }).click();
await page.waitForURL("**/create/greeting/");
await ready();
await click("Menu");
await page.getByRole("link", { name: "Reflect", exact: true }).click();
await page.waitForURL("**/#stories");
await click("Menu");
await page.getByRole("link", { name: "Midnight", exact: true }).click();
await page.waitForURL("**/#celebrate");
const checkSelector = async () => {
  assert.equal(await button("Animated stars").count(), 0);
  const selector = page.getByRole("combobox", { name: "Countdown city" });
  await selector.waitFor();
  const box = await selector.boundingBox();
  assert(Math.abs(box.x + box.width / 2 - page.viewportSize().width / 2) < 1);
};
const finale = page.locator("#celebrate");
await finale.getByRole("heading", { name: /Meet me at midnight\./ }).waitFor();
await finale.getByRole("timer").waitFor();
assert.equal(await finale.locator("select,button").count(), 0);
assert.equal(await finale.locator("a").count(), 1);
await page.getByRole("link", { name: "Celebrate with me" }).click();
await page.waitForURL("**/midnight/");
await ready();
await checkSelector();
assert.equal(await page.locator(".starlight").count(), 0);
assert.equal(
  await button("Ambient sound").getAttribute("aria-pressed"),
  "false",
);
await click("Ambient sound");
assert.equal(
  await button("Ambient sound").getAttribute("aria-pressed"),
  "true",
);
await page.emulateMedia({ reducedMotion: "no-preference" });
await page.locator(".starlight").waitFor({ state: "attached" });
const stars = await page.locator(".starlight b").count();
assert(stars > 0 && stars <= 20);
const city = page.locator("select");
await city.selectOption({ label: "Mumbai" });
await page.waitForFunction(() =>
  document
    .querySelector(".digits")
    ?.lastElementChild.textContent.startsWith("02"),
);
const selectedCity = await city.inputValue();
await page.emulateMedia({ reducedMotion: "reduce" });
await page.locator(".starlight").waitFor({ state: "detached" });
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
await page.emulateMedia({ reducedMotion: "no-preference" });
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
await page.goto(base + "play/wish-jar/#mine");
await page.waitForURL("**/saved/wishes/");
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
await finale.getByRole("heading", { name: "Hello, 2027" }).waitFor();
assert.equal(await finale.getByRole("timer").count(), 0);
await browser.close();
console.log(
  "PASS mobile navigation, sound, motion, midnight boundaries, wish, card and clear",
);
