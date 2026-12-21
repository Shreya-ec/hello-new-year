import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const base = process.env.BASE || "http://127.0.0.1:3177/";
const errors = [];
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const go = async (route) => {
  await page.goto(base + route + "/");
  await page.waitForTimeout(450);
};
page.setDefaultTimeout(5000);
page.on("pageerror", (e) => errors.push(e.message));
const text = page.locator("textarea");
async function project(key, value) {
  return page.evaluate(
    ([key, value]) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("hello-2027");
        req.onsuccess = () => {
          const tx = req.result.transaction("projects", "readwrite");
          const store = tx.objectStore("projects");
          if (value !== undefined) store.put(value, key);
          const result = store.get(key);
          tx.oncomplete = () => {
            req.result.close();
            resolve(result.result);
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    [key, value],
  );
}
try {
  await go("create/future-self");
  assert(await page.getByRole("button", { name: "Preview" }).isDisabled());
  await text.fill("First draft");
  await page.waitForTimeout(180);
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector("textarea")?.value === "First draft",
  );
  await text.fill("Updated draft");
  await page.waitForTimeout(180);
  const prior = await project("letter");
  assert.equal(prior.text, "Updated draft");
  await project("letter", { ...prior, open: "bad-date", date: "2026-02-31" });
  await page.reload();
  await click("Preview");
  await page.getByText("Updated draft").waitFor();
  if (
    !(await page
      .getByRole("button", { name: "Calendar reminder" })
      .isDisabled())
  )
    errors.push("Invalid stored date allowed a broken calendar reminder");
  await click("Edit letter");
  await page.locator("summary").click();
  await page.getByLabel("Open on").fill("2027-07-23");
  await click("Preview");
  const [ics] = await Promise.all([
    page.waitForEvent("download"),
    click("Calendar reminder"),
  ]);
  const file = await readFile(await ics.path(), "utf8");
  assert(file.includes("DTSTART;VALUE=DATE:20270723\r\n"));
  assert(!file.includes("Updated draft"));
  console.log(
    "Checked letter edit, refresh, damaged dates and private calendar export",
  );
  for (const [key, route, bad] of [
    ["greeting", "create/greeting", { audience: 90 }],
    [
      "bucket",
      "create/bucket-list",
      [{ goal: "Old", category: -1, done: true }],
    ],
    ["wishes", "play/wish-jar", ["One", null]],
    ["vision", "create/vision-board", { items: "invalid" }],
    ["midnight-city", "midnight", {}],
  ]) {
    await project(key, bad);
    await page.evaluate((key) => localStorage.setItem(key, "{broken"), key);
    await go(route);
    assert.deepEqual(await project(key), bad);
    assert(await page.locator("main h1").first().isVisible());
    assert.equal(
      await page.evaluate((key) => localStorage.getItem(key), key),
      "{broken",
    );
  }
  assert.equal((await project("letter")).text, "Updated draft");
  console.log(
    "Checked invalid IndexedDB records, localStorage noise and unrelated saved work",
  );
  await project("wishes", []);
  await click("Make a wish");
  await text.fill("unsubmitted");
  await click("Celebration card");
  await page.locator("main input").fill("Sam");
  await click("Make a wish");
  await text.waitFor();
  if ((await text.inputValue()) !== "unsubmitted")
    errors.push("Switching panels lost private draft");
  await click("Celebration card");
  if ((await page.locator("main input").inputValue()) !== "Sam")
    errors.push("Switching panels lost signature");
  assert.deepEqual(await project("wishes"), []);
  await page.evaluate(() => {
    navigator.canShare = () => true;
    navigator.share = async () => {
      throw new DOMException("Dismissed", "AbortError");
    };
  });
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    }),
  );
  await click("Copy text");
  const dialog = page.getByRole("dialog", { name: "Copy text" });
  const copyField = dialog.getByRole("textbox");
  assert.match(await copyField.inputValue(), /Sam/);
  assert.doesNotMatch(await copyField.inputValue(), /unsubmitted/);
  assert(
    await copyField.evaluate(
      (el) =>
        el.selectionStart === 0 &&
        el.selectionEnd === el.value.length &&
        el === document.activeElement,
    ),
  );
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert(
    await page
      .getByRole("button", { name: "Copy text" })
      .evaluate((el) => el === document.activeElement),
  );
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    }),
  );
  await click("Copy text");
  await page.waitForFunction(() => window.copied?.includes("Sam"));
  console.log(
    "Checked clipboard fallback, selection, Escape, focus and simulated copying",
  );
  let downloads = 0;
  page.on("download", () => downloads++);
  await click("Share");
  await page.waitForTimeout(400);
  assert.equal(downloads, 0);
  await page.evaluate(() => {
    navigator.share = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  const [fallback] = await Promise.all([
    page.waitForEvent("download", { timeout: 2200 }).catch(() => null),
    click("Share"),
  ]);
  if (!fallback) errors.push("Share rejected without fallback");
  else
    assert.equal((await sharp(await fallback.path()).metadata()).width, 1200);
  console.log(
    "Checked panel switching, share dismissal and permission failure",
  );
  await page.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw Error("Storage denied");
      },
    }),
  );
  await go("midnight");
  await click("Make a wish");
  await text.fill("Please keep this wish");
  await click("Add a wish");
  await page.getByText(/Could not save/).waitFor();
  if ((await text.inputValue()) !== "Please keep this wish")
    errors.push("Failed save erased wish");
  console.log("Checked blocked storage", errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
