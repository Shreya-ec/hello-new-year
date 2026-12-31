import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import sharp from "sharp";
const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: "reduce",
});
p.setDefaultTimeout(10000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = (name) => button(name).tap();
const select = (name, n) =>
  p.getByRole("combobox", { name, exact: true }).selectOption(String(n));
const board = p.locator('canvas[aria-label="Vision board"]');
const read = (key) =>
  p.evaluate(
    (key) =>
      new Promise((res, rej) => {
        const req = indexedDB.open("hello-2027");
        req.onsuccess = () => {
          const db = req.result;
          const pull = db
            .transaction("projects")
            .objectStore("projects")
            .get(key);
          pull.onsuccess = () => {
            res(pull.result);
            db.close();
          };
          pull.onerror = () => rej(pull.error);
        };
        req.onerror = () => rej(req.error);
      }),
    key,
  );
const loaded = () =>
  p.waitForFunction(
    () =>
      !Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent.trim() === "Download PNG",
      )?.disabled,
  );
const saved = () =>
  p
    .getByRole("status")
    .getByText("Saved in this browser")
    .or(p.getByText("Saved in this browser", { exact: true }))
    .first()
    .waitFor();
const check = async () => {
  await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const result = await p.evaluate(async () =>
    (
      await window.axe.run({
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
      })
    ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  );
  assert.deepEqual(result, []);
};
try {
  await p.goto(base + "create/");
  await p.getByText("Soft Life", { exact: true }).waitFor();
  await tap("Next template");
  await p.getByText("Growth", { exact: true }).waitFor();
  await p.getByText("Start creating").tap();
  await board.waitFor();
  await loaded();
  assert.equal(await read("vision"), undefined);
  await tap("Save");
  await saved();
  const initial = await read("vision");
  assert.equal(initial.template, 7);
  assert(!initial.items.some((i) => i.type === "sticker"));
  await tap("Quick edit");
  await saved();
  const shuffled = await read("vision");
  assert.notEqual(shuffled.bg, initial.bg);
  assert.notEqual(shuffled.items[0].x, initial.items[0].x);
  assert.deepEqual(
    shuffled.items.map((it) => it.value),
    initial.items.map((it) => it.value),
  );
  await tap("Undo");
  await saved();
  assert.deepEqual(await read("vision"), initial);
  await check();
  const touch = await p.context().newCDPSession(p);
  const r = await board.boundingBox();
  const send = (type, x, y) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x: r.x + r.width * x, y: r.y + r.height * y }] : [],
    });
  await send("touchStart", 0.22, 0.23);
  for (let n = 1; n <= 8; n++)
    await send("touchMove", 0.22 + 0.025 * n, 0.23 + 0.02 * n);
  await p.waitForTimeout(130);
  assert.deepEqual(await read("vision"), initial);
  await send("touchEnd");
  await p.waitForTimeout(220);
  const moved = await read("vision");
  assert(
    Math.abs(moved.items[0].x - 0.26) < 0.014 &&
      Math.abs(moved.items[0].y - 0.23) < 0.014,
  );
  await tap("Undo");
  await saved();
  assert.deepEqual(await read("vision"), initial);
  await tap("Redo");
  await saved();
  assert.deepEqual(await read("vision"), moved);
  console.log(
    "PASS template preview, touch drag, one commit per gesture, undo and redo",
  );
  await tap("Add");
  const photos = p.getByRole("group", { name: "Photos to add" });
  assert.equal(await photos.getByRole("button").count(), 15);
  assert(
    await photos.evaluate(
      (el) =>
        el.scrollWidth > el.clientWidth && el.scrollHeight <= el.clientHeight,
    ),
    "Sample photos should stay in one scrollable row",
  );
  await tap("Add photo of letter");
  await saved();
  assert.equal((await read("vision")).items.length, moved.items.length + 1);
  await tap("Undo");
  await saved();
  assert.deepEqual(await read("vision"), moved);
  await tap("Add");
  const input = p.locator("input[type=file]");
  await input.setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("unreadable"),
  });
  await p.getByText(/Choose a readable/).waitFor();
  assert.deepEqual(await read("vision"), moved);
  await p.getByText(/Choose a readable/).waitFor({ state: "hidden" });
  await input.evaluate((el) => {
    const files = new DataTransfer();
    files.items.add(
      new File([new Uint8Array(25000001)], "oversized.jpg", {
        type: "image/jpeg",
      }),
    );
    el.files = files.files;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await p.getByText(/Choose a readable/).waitFor();
  assert.deepEqual(await read("vision"), moved);
  const image = await sharp({
    create: { width: 5200, height: 3200, channels: 3, background: "#147dba" },
  })
    .jpeg()
    .toBuffer();
  await input.setInputFiles({
    name: "landscape.jpg",
    mimeType: "image/jpeg",
    buffer: image,
  });
  await p.getByText("Replace photo", { exact: true }).waitFor();
  await saved();
  const uploaded = await read("vision");
  const decode = async (v) =>
    await sharp(Buffer.from(v.split(",")[1], "base64")).metadata();
  assert.equal((await decode(uploaded.items.at(-1).value)).width, 1800);
  await input.setInputFiles("public/muse9.webp");
  await p.waitForFunction(() => !document.querySelector("fieldset").disabled);
  await saved();
  const replaced = await read("vision");
  assert.equal(replaced.items.length, uploaded.items.length);
  assert.notEqual(replaced.items.at(-1).value, uploaded.items.at(-1).value);
  if (process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/board.png",
      fullPage: true,
    });
  await tap("Delete selected photo");
  await saved();
  assert.equal((await read("vision")).items.length, replaced.items.length - 1);
  await tap("Undo");
  await saved();
  assert.deepEqual(await read("vision"), replaced);
  await tap("Design");
  await tap("Sage background");
  await saved();
  assert.equal((await read("vision")).bg, "#d9e1d6");
  await select("Layout", 1);
  await saved();
  const flat = await read("vision");
  assert.deepEqual(
    flat.items.map((i) => i.value),
    replaced.items.map((i) => i.value),
  );
  assert(flat.items.every((i) => i.angle === 0));
  await select("Layout", 0);
  await saved();
  await p.locator("input[type=color]").evaluate((el) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(el, "#aabbcc");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await saved();
  await loaded();
  const final = await read("vision");
  assert.equal(final.bg, "#aabbcc");
  assert.deepEqual(final.items, replaced.items);
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    tap("Download PNG"),
  ]);
  const exported = sharp(await dl.path());
  const pixel = await exported
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer();
  assert.deepEqual([...pixel], [170, 187, 204]);
  await p.goto(base + "create/");
  await tap("Previous template");
  await p.getByText("Start creating").tap();
  await button("Continue my board").waitFor();
  p.once("dialog", (d) => d.dismiss());
  await tap("Start with Adventure");
  assert.deepEqual(await read("vision"), final);
  await tap("Continue my board");
  await board.waitFor();
  await check();
  console.log(
    "PASS large image resize, replacement, layouts, exported pixels and saved board protection",
  );
  await p.goto(base + "create/bucket-list/");
  for (const [category, wish] of [
    ["Travel", "Lisbon"],
    ["Career", "Exhibit"],
    ["Travel", "Riga"],
  ]) {
    await tap(category);
    await p.getByLabel("My wish", { exact: true }).fill(wish);
    await tap("Add wish");
    await saved();
    await tap("Back");
    await button("Travel").waitFor();
  }
  assert.equal(await p.locator("main article").count(), 8);
  assert.equal(await p.locator("main article").filter({has: button("Travel")}).locator("li").count(), 2);
  await tap("Travel");
  await button("Later").first().tap();
  assert.deepEqual(
    (await read("bucket")).map((w) => w.goal),
    ["Lisbon", "Exhibit", "Riga"],
  );
  await p.goto(base + "create/greeting/");
  await select("Theme & palette", 2);
  await p.reload();
  await p.waitForFunction(
    () =>
      document.querySelector('select[aria-label="Theme & palette"]')
        ?.selectedOptions[0]?.textContent === "Lavender",
  );
  await p.goto(base + "reset/");
  await p
    .getByText("What would make life feel a little lighter right now?")
    .waitFor();
  for (const area of [
    "Clear your mind",
    "Rest and recharge",
    "Declutter your devices",
    "Tidy your space",
    "Review your spending",
    "Build a small habit",
  ]) {
    assert.equal(await button("Download reset summary PDF").count(), 0);
    await tap(area);
    assert.equal(await p.locator(".rest h2").count(), 1);
    await tap("I did it");
    assert.equal(await button("Download reset summary PDF").count(), 0);
    await tap("Finish here");
    assert.equal(
      await p
        .getByRole("group", { name: "Reset options" })
        .getByRole("button")
        .count(),
      6,
    );
    await tap("Choose another reset");
  }
  await p.reload();
  await tap("Clear your mind");
  await p.getByRole("heading", { name: /Fill half/ }).waitFor();
  const [pdf] = await Promise.all([
    p.waitForEvent("download"),
    (async () => {
      await tap("Finish here");
      await tap("Download reset summary PDF");
    })(),
  ]);
  assert.match(pdf.suggestedFilename(), /\.pdf$/);
  assert.deepEqual(errors, []);
  console.log("PASS category reordering, six reset paths, resume and PDF");
} finally {
  await browser.close();
}
