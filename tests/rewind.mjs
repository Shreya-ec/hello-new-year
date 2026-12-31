import { expectSharePreview } from "./share-preview.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import sharp from "sharp";

const browser = await chromium.launch({ channel: "chrome" });
const base = (process.env.BASE || "http://127.0.0.1:3177/") + "reflect/";
const url = base + "2026-wrapped/";
const page = await browser.newPage({
  viewport: { width: 1366, height: 900 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(8000);
const errors = [];
const secret = "Private test phrase 8246";
const methods = new Set();
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  methods.add(r.method());
  if (
    !["GET", "HEAD"].includes(r.method()) ||
    r.url().includes(encodeURIComponent(secret)) ||
    r.postData()?.includes(secret) ||
    (r.url().startsWith("http") &&
      !r.url().startsWith(base.split("reflect/")[0]))
  )
    errors.push([r.method(), r.url().slice(0, 100)]);
});
const button = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const link = (name) => page.getByRole("link", { name, exact: true }).click();
const text = page.locator("textarea:visible");
const canvas = page.locator("canvas");
async function projects(items = {}) {
  return page.evaluate(
    (input) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("hello-2027");
        req.onsuccess = () => {
          const tx = req.result.transaction("projects", "readwrite");
          const store = tx.objectStore("projects");
          for (const [key, value] of Object.entries(input))
            store.put(value, key);
          const values = store.getAll(),
            keys = store.getAllKeys();
          tx.oncomplete = () => {
            req.result.close();
            resolve(
              Object.fromEntries(
                keys.result.map((k, i) => [k, values.result[i]]),
              ),
            );
          };
          tx.onerror = () => reject(tx.error);
        };
        req.onerror = () => reject(req.error);
      }),
    items,
  );
}
async function check(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(180);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    name + " overflow",
  );
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run({
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
      })
    ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  );
  assert.deepEqual(violations, [], name + JSON.stringify(violations));
  if (process.env.SHOTS)
    await sharp(await page.screenshot({ fullPage: true }))
      .resize({ width: Math.min(980, page.viewportSize().width) })
      .png()
      .toFile(process.env.SHOTS + "/" + name + ".png");
}
try {
  await page.goto(base);
  const coverPhoto = page.locator("main figure img").first();
  await coverPhoto.waitFor();
  assert.equal(await coverPhoto.getAttribute("src"), "/holi-nandgaon.webp");
  assert(
    await coverPhoto.evaluate(async (photo) => {
      await photo.decode();
      return photo.naturalWidth > 0;
    }),
  );
  await link("Turn the first page");
  await button("A trip").waitFor();
  await click("See my recap");
  await button("Back to my pages").waitFor();
  assert.equal(await canvas.count(), 0);
  await click("Edit memories");
  await click("A trip");
  await click("Continue");
  await text.fill("On the train to the coast");
  await click("Save & return");
  await page.waitForURL(base);
  await link("Resume my book");
  await text.waitFor();
  assert.equal(await text.inputValue(), "On the train to the coast");
  await page.getByRole("button", { name: /Let It Go/ }).click();

  await text.fill(secret);
  assert(!JSON.stringify(await projects()).includes(secret));
  await click("Let it go");
  await button("Release another note").waitFor();
  await check("release");
  await click("Continue");
  await click("Courage");
  await click("Continue");
  await text.fill("Keep a little room for days like these.");
  await click("Reveal recap");
  await canvas.waitFor();
  assert.match(await canvas.getAttribute("aria-label"), /train to the coast/);
  assert(!(await canvas.getAttribute("aria-label")).includes(secret));
  await check("recap");
  assert(!JSON.stringify(await projects()).includes(secret));
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => true,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async ({ files }) =>
        (window.shared = [files.length, files[0].type, files[0].size]),
    });
  });
  await click("Share");
  const [n, mime, size] = await page.evaluate(() => window.shared);
  assert.equal(n, 1);
  assert.equal(mime, "image/png");
  assert(size > 10000);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "canShare", { value: () => false }),
  );
  await expectSharePreview(
    page,
    button("Share"),
    size,
    "/reflect/2026-wrapped/",
  );
  console.log(
    "PASS empty book, save & resume, private release, PNG sharing and fallback",
  );
  const old = {
    wrapped: [
      "Old win",
      "By the lake",
      "A surprise",
      "Practice",
      "Sam",
      "Old private text",
      "Brave",
      "Keep going",
    ],
    journal: ["A long note", ...Array(7).fill("")],
    thanks: ["Daisies"],
  };
  await projects({ ...old, rewind: "bad record" });
  await page.reload();
  await text.waitFor();
  assert.equal(await text.inputValue(), "By the lake");
  await click("Earlier notes");
  assert.equal(await text.inputValue(), "A long note");
  await click("Return to Rewind");
  await page.getByRole("button", { name: /The Gratitude/ }).click();
  await page.getByLabel("Add from gratitude journal").selectOption("0");
  assert.equal(await text.inputValue(), "Daisies");
  await click("See my recap");
  await canvas.waitFor();
  const all = await projects();
  for (const [k, v] of Object.entries(old)) assert.deepEqual(all[k], v);
  assert(!JSON.stringify(all.rewind).includes("Old private text"));
  await click("Edit memories");
  assert.equal(await page.locator('a[href*="memory-museum"]').count(), 0);
  // Albums saved before photo creation moved to Vision Board remain editable.
  const museum = await Promise.all(
    ["public/muse3.webp", "public/muse7.webp"].map(async (file) => ({
      src:
        "data:image/jpeg;base64," +
        (await sharp(file).resize(128).jpeg().toBuffer()).toString("base64"),
      caption: "",
      date: "",
    })),
  );
  await projects({ museum });
  await click("Privacy & saved work");
  await link("Memory Scrapbook");
  await page.waitForURL(base + "memory-museum/");
  assert.equal(await page.locator("input[type=file]").count(), 0);
  await page.locator("input[type=text]").first().fill("Italy");
  await page.locator("input[type=date]").first().fill("2026-06-01");
  await click("Quick edit");
  assert.equal(
    await page.locator("input[type=text]").last().inputValue(),
    "Italy",
  );
  await click("Undo");
  assert.equal(
    await page.locator("input[type=text]").first().inputValue(),
    "Italy",
  );
  await button("Later").first().click();
  await link("Preview my recap");
  await canvas.waitFor();
  assert.match(await canvas.getAttribute("aria-label"), /Italy · 2026-06-01/);
  await page.locator("main summary").click();
  await click("Include photo 1");
  await canvas.waitFor();
  await check("chosen");
  const [combined] = await Promise.all([
    page.waitForEvent("download"),
    click("Download all pages as one image"),
  ]);
  const output = await sharp(await combined.path()).metadata();
  assert.equal(output.width, 1200);
  assert.equal(output.height, 3000);
  assert.equal((await projects()).museum[0].omitted, true);
  await page.goto(base);
  await page.locator('main figure img[src^="data:image/"]').waitFor();
  assert.equal(
    await page.locator('main img[src="/holi-nandgaon.webp"]').count(),
    1,
  );
  assert.equal((await projects()).museum.length, 2);
  console.log(
    "PASS earlier notes, malformed draft, gratitude, dates, photo order and choices",
  );
  await projects({
    rewind: { step: 42, answers: { proud: 34, release: "hidden" } },
    museum: [
      { src: "data:image/jpeg;base64,AAAA", caption: "Old caption", date: 0 },
      null,
    ],
  });
  await page.goto(url);
  await button("A trip").waitFor();
  await click("See my recap");
  await canvas.waitFor();
  assert.match(await canvas.getAttribute("aria-label"), /Old caption/);
  assert.doesNotMatch(await canvas.getAttribute("aria-label"), /hidden/);
  await page.getByText(/missing photo/).waitFor();
  await link("Open saved scrapbook");
  await page
    .getByText(/Photo unavailable/)
    .first()
    .waitFor();
  await Promise.all([page.waitForEvent("download"), click("Download collage")]);
  console.log(
    "PASS photos-only recap with missing images and malformed fields",
  );
  await projects({
    rewind: { step: 0, answers: {} },
    wrapped: [],
    journal: [],
    museum: [],
  });
  for (const width of [397, 320, 820]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto(base);
    await link("Resume my book");
    await button("A trip").waitFor();
    await check("prompt" + width);
    if ((await button("A trip").getAttribute("aria-pressed")) !== "true")
      await button("A trip").press("Enter");
    await click("See my recap");
    await canvas.waitFor();
    await check("result" + width);
  }
  await page.setViewportSize({ width: 360, height: 740 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await projects({ museum: [...museum, ...museum] });
  await page.goto(base + "memory-museum/");
  await click("Edit photo 1");
  await page.locator("input[type=text]").first().fill("Sunday walk");
  await click("Done editing photo 1");
  await page.getByText("Sunday walk").waitFor();
  if (process.env.SHOTS)
    await page.screenshot({
      path: process.env.SHOTS + "/album.png",
      fullPage: true,
    });
  await link("Return to Rewind");
  await button("A trip").waitFor();
  await click("Continue");
  await button("A long hug").waitFor();
  await page.waitForFunction(() =>
    document.getAnimations().some((a) => a.animationName === "foldAway"),
  );
  await page.waitForFunction(
    () => !document.documentElement.hasAttribute("data-rewind-turn"),
  );
  await click("See my recap");
  const preview = page.locator('canvas[role="img"]');
  await preview.waitFor();
  const height = (await preview.boundingBox()).height;
  for (const action of ["Next page", "Previous page"]) {
    await click(action);
    assert(await preview.isVisible());
    await page.locator("canvas[aria-hidden=true]").waitFor();
    assert(Math.abs((await preview.boundingBox()).height - height) < 0.1);
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + "/" + action + ".png",
      });
    await page
      .locator("canvas[aria-hidden=true]")
      .waitFor({ state: "detached" });
  }
  await page.goto(base + "memory-museum/");
  page.once("dialog", (d) => d.accept());
  await click("Remove photo 1");
  assert.equal(
    await page.getByRole("button", { name: /Remove photo/ }).count(),
    3,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  console.log(
    "PASS mobile album, chapter animation, recap in both directions and photo deletion",
  );
  await page.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new Error("Storage denied");
      },
    }),
  );
  await page.goto(url);
  await button("A trip").press("Enter");
  await page
    .getByRole("button", { name: /^Save (progress|& return)$/ })
    .click();
  await page.getByText(/Couldn’t save/).waitFor();
  await click("See my recap");
  await canvas.waitFor();
  await Promise.all([page.waitForEvent("download"), click("Download PNG")]);
  console.log(
    "PASS storage unavailable, draft retained and exportable in the current tab",
  );
  console.log("Network methods", ...methods);
  assert.deepEqual(errors, []);
  console.log("PASS keyboard-accessible forms and responsive recap checks");
} finally {
  await browser.close();
}
