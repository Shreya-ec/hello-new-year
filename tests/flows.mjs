import { expectSharePreview } from "./share-preview.mjs";
import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  acceptDownloads: true,
  ...(process.env.MOBILE && {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  }),
});
page.setDefaultTimeout(13000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 250));
});
const wait = async () => page.waitForTimeout(380);
const go = async (path) => {
  const res = await page.goto(
    (process.env.BASE || "http://127.0.0.1:3177/") + path + "/",
    { timeout: 60000 },
  );
  assert.equal(res.status(), 200);
  await wait();
  console.log(path);
};
const el = (q) => page.locator(q).first(),
  button = (name) => page.getByRole("button", { name, exact: true }).first(),
  click = async (name) => {
    await button(name).click();
    // Rewind replaces the prompt inside the browser's view transition callback.
    if (["Continue", "Skip", "Back"].includes(name))
      await page
        .locator("html[data-rewind-turn]")
        .waitFor({ state: "detached" });
  },
  fill = (s) => el("textarea").fill(s);
async function download(name, ext = "png") {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    click(name),
  ]);
  const data = await readFile(await file.path());
  assert(file.suggestedFilename().endsWith(ext));
  if (ext === "png") {
    const m = await sharp(data).metadata();
    assert(m.width >= 1080);
    console.log(name, m.width, m.height);
  }
  if (ext === "pdf") {
    assert.equal(data.subarray(0, 4).toString(), "%PDF");
    assert(data.length > 5000);
    console.log(name, data.length);
  }
  if (ext === "ics") assert(data.toString().includes("BEGIN:VEVENT"));
}
const phase = process.argv[2] || "all";
if (["all", "reflect"].includes(phase)) {
  await go("explore");
  await page.getByRole("heading", { name: "The Grape Theory" }).waitFor();
  assert.equal(
    await page
      .getByRole("group", { name: "Choose a country" })
      .getByRole("button")
      .count(),
    10,
  );
  await click("Celebration Ideas");
  await click("Solo & peaceful");
  await click("Year-end rituals");
  await el("input").check();
  await wait();
  await page.reload();
  await wait();
  await click("Year-end rituals");
  assert(await el("input").isChecked());
  await go("reflect/2026-wrapped");
  await click("A trip");
  await click("Continue");
  await click("Skip");
  await click("Starting something");
  await click("See my recap");
  await el("canvas[aria-label*='Starting something']").waitFor();
  assert.match(await el("canvas").getAttribute("aria-label"), /A trip/);
  await click("Edit memories");
  await click("Back");
  await click("Back");
  for (let i = 0; i < 15; i++) {
    if (i === 12) {
      await click("Skip");
      continue;
    }
    await fill("Memory " + i);
    if (i === 1) {
      await click("Back");
      assert.equal(await el("textarea").inputValue(), "Memory 0");
      await click("Continue");
    }
    await click(i === 14 ? "Reveal recap" : "Continue");
  }
  await download("Download PNG");
  await click("Next page");
  await download("Download PNG");
  await click("Edit memories");
  await page.reload();
  await el("textarea").waitFor();
  assert.equal(await el("textarea").inputValue(), "Memory 14");
  await go("reflect/year-end");
  await fill("A year of discovery. ".repeat(240));
  await click("See my recap");
  await download("Download journal PDF", "pdf");
  await go("reflect/memory-museum");
  assert.equal(await page.locator("input[type=file]").count(), 0);
  await page.getByRole("link", { name: "Open Vision Board Studio" }).click();
  await button("Adventure").waitFor();
  await go("reflect/gratitude");
  await page.getByLabel("Save a thought").fill("Warm coffee");
  await click("Save a thought");
  await wait();
  await page.reload();
  await page
    .locator("main details")
    .getByText(/Warm coffee/)
    .waitFor();
  await download("Download gratitude journal", "pdf");
  await go("reflect/leave-it");
  await fill("Worry");
  await click("Let it go");
  await click("Let go of another");
}
if (["all", "create"].includes(phase)) {
  await go("create/vision-board");
  await click("Adventure");
  await click("Design");
  page.on("dialog", (d) => d.accept());
  const select = (label, index) =>
    page
      .getByRole("combobox", { name: label, exact: true })
      .selectOption(String(index));
  for (let n = 1; n <= 5; n++) await select("Template", n);
  await select("Layout", 1);
  await select("Layout", 0);
  await click("Add");
  await click("Add text");
  await page.getByLabel("Text", { exact: true }).fill("A new path");
  await click("Add");
  await click("Affirmation");
  await click("Add");
  await click("Add sticker 🎀");
  await click("Delete piece");
  await click("Add");
  await el("input[type=file]").setInputFiles("public/muse3.webp");
  await wait();
  await page.getByLabel("Width", { exact: true }).fill("0.5");
  await el("canvas").scrollIntoViewIfNeeded();
  const rect = await el("canvas").boundingBox();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 0.3, rect.y + rect.height * 0.3, {
    steps: 5,
  });
  await page.mouse.up();
  await wait();
  await page.reload();
  await wait();
  await click("Continue my board");
  await click("Edit");
  assert.match(await page.locator("fieldset").innerText(), /A new path/);
  await click("Design");
  for (let n = 0; n < 4; n++) {
    await select("Canvas size", n);
    await click("Preview");
    await download("Download PNG");
    await click("Edit board");
  }
  await go("create/bucket-list");
  await click("Travel");
  await el("input").fill("See Japan");
  await click("Add wish");
  await click("Back");
  await click("Learning");
  await click("Make my first clay bowl");

  await click("Mark as done");
  await page.getByText("Saved in this browser", { exact: true }).waitFor();
  await click("Next category");
  await page.getByRole("heading", { name: "Experiences" }).waitFor();
  await click("Back");
  await page.getByRole("button", { name: "Learning", exact: true }).waitFor();
  await page.reload();
  await page.locator("main article s").getByText("Make my first clay bowl").waitFor();
  await click("Learning");
  assert.equal(
    await page.locator('main article button[aria-pressed="true"]').count(),
    1,
  );
  await download("Download list PDF", "pdf");
  await click("Remove wish");
  await button("Make my first clay bowl").waitFor();
  await go("create/future-self");
  await el("main summary").click();
  await el("input[type=date]").fill("2026-12-31");
  await fill("Remember this day.");
  await click("Preview");
  await download("Download letter PDF", "pdf");
  await download("Calendar reminder", "ics");
  await click("Edit letter");
  await go("create/greeting");
  await select("For", 2);
  await page.getByText("Personalise the message").click();
  await page.getByLabel("Recipient").fill("Alex");
  await fill("You made this year.");
  await page.getByLabel("Sender").fill("Jo");
  await page.getByText("Style the card").click();
  await select("Theme & palette", 1);
  await select("Typography", 1);
  await select("Decoration", 1);
  await click("Solid colour");
  await download("Download PNG");
  await page.evaluate(() => {
    navigator.canShare = () => true;
    navigator.share = async ({ files }) => {
      window.shared = files[0].type;
    };
  });
  await click("Share");
  await page.waitForFunction(() => window.shared === "image/png");
  await page.evaluate(() => (navigator.canShare = () => false));
  await expectSharePreview(page, button("Share"));
  await go("create/goodies");
  for (const item of [
    "Wallpaper",
    "Calendar",
    "Habit tracker",
    "Affirmation",
    "Planner",
    "Social template",
  ]) {
    await click(item);
    if (item === "Affirmation")
      await page
        .getByLabel("Edit affirmation")
        .fill("Small steps are enough for today.");
    if (item === "Social template") {
      await page
        .getByLabel("Title", { exact: true })
        .fill("My favourite plans");
      await page
        .getByLabel("Prompt", { exact: true })
        .fill("A city to explore");
      await page.getByLabel("Your answer (optional)").fill("Jaipur");
      await page.getByLabel("Edit section").selectOption("2");
      await page
        .getByLabel("Your answer (optional)")
        .fill("The mountains in spring");
    }
    for (const variant of ["Dusk", "Morning"]) {
      await click(variant);
      await download("Download PNG");
      if (
        process.env.SHOTS &&
        ["Affirmation", "Social template"].includes(item)
      ) {
        await sharp(
          Buffer.from(
            (
              await page
                .locator("canvas[aria-label]")
                .evaluate((el) => el.toDataURL())
            ).split(",")[1],
            "base64",
          ),
        )
          .resize(300)
          .toFile(process.env.SHOTS + "/" + item + variant + ".png");
      }
    }
  }
}
if (["all", "play"].includes(phase)) {
  await go("reset");
  for (let i = 0; i < 6; i++) {
    await page.locator(".pictures button").nth(i).click();
    await click("I did it");
    await click("Finish here");
    await click("Choose another reset");
  }
  await page.reload();
  await wait();
  await click("Clear your mind");
  assert.match(await el(".rest").innerText(), /half a page/);
  await click("Skip");
  await click("Finish here");
  await download("Download reset summary PDF", "pdf");
  await go("play/2027-era");
  await click("Under a blanket");
  await click("Previous");
  await click("Skip");
  for (const choice of ["Linen sheets", "Ease", "A reading nook", "Gentle"])
    await click(choice);
  await download("Download PNG");
  await click("Play again");
  await go("play/fortune");
  await click("Star");
  await click("Draw another");
  await click("Moon");
  await download("Download PNG");
  await go("play/party-games");
  await click("Most likely to");
  await click("Next round");
  await click("Other games");
  await click("2026 memory quiz");
  for (let i = 0; i < 4; i++) await click("Skip round");
  await fill("We went to the beach");
  await page.getByLabel(/Who was there/).fill("Kai");
  await click("Hide and pass");
  await click("Reveal answer");
  await click("Got it");
  await click("Play again");
  await click("Other games");
  await click("Would you rather");
  await el(".chip").click();
  await click("Next round");
  await click("Other games");
  await click("2026 memory quiz");
  await fill("Tacos");
  await click("Hide and pass");
  await click("Reveal answer");
  await click("Got it");
  await go("saved/wishes");
  await fill("A sunny day");
  await click("Save wish");
  await click("Open wish 1");
  await click("Fold it back up");
  await wait();
  await page.reload();
  await click("Open a random wish");
  await download("Download PNG");
}
assert.deepEqual(errors, []);
await browser.close();
console.log("PASS");
