import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE || "http://127.0.0.1:3177/";
const errors = [];
try {
  for (const width of [390, 1366]) {
    const mobile = width === 390;
    const p = await browser.newPage({
      viewport: { width, height: 844 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (err) => errors.push(err.message));
    await p.addInitScript(() => {
      const paint = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        if (this.canvas.height === 1920 && this.canvas.width === 1080)
          (this.canvas.eraWords ??= []).push({ text, colour: this.fillStyle });
        return paint.call(this, text, ...args);
      };
      Object.defineProperty(navigator, "canShare", {
        value: ({ files }) => files[0]?.type === "image/png",
      });
      Object.defineProperty(navigator, "share", {
        value: async ({ files, text }) => {
          window.lastFile = files[0];
          window.caption = text;
          window.lastShare = files[0].name;
        },
      });
    });
    const button = (name) => p.getByRole("button", { name, exact: true });
    const click = async (name) =>
      mobile ? button(name).tap() : button(name).click();
    const share = async (path) => {
      await p.evaluate(() => {
        window.caption = undefined;
      });
      await click("Share");
      await p.waitForFunction(() => window.caption);
      const caption = await p.evaluate(() => window.caption);
      assert.equal(
        caption.split(" ").at(-1),
        "https://hellonewyear.pages.dev/play/" + path,
      );
      assert.doesNotMatch(caption, /Mia|Sam|Kai|Soup|Missed the last train/);
    };
    const go = async (path) => {
      await p.goto(base + path);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(250);
    };
    const shot = async (name) => {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
      if (!process.env.SHOTS) return;
      await p.waitForTimeout(540);
      await sharp(await p.screenshot({ fullPage: true }))
        .resize({ width: Math.min(width, 850) })
        .png()
        .toFile(process.env.SHOTS + "/" + name + width + ".png");
    };
    const label = () => p.locator("canvas").getAttribute("aria-label");
    await go("play/");
    await shot("play");
    await button("Spin for a surprise").press("Enter");
    const outcome = p.locator("output strong");
    await outcome.waitFor();
    const picked = await p
      .locator('main a[data-picked="true"]')
      .getAttribute("href");
    assert(
      (await outcome.innerText()).includes(
        await p.locator('main a[data-picked="true"] h2').innerText(),
      ),
    );
    await p.waitForTimeout(1050);
    assert.equal(p.url(), base + "play/");
    await p.waitForURL(/play\/(fortune|wish-jar|2027-era|party-games)\//);
    assert.equal(
      new URL(p.url()).pathname.replace(/\/$/, ""),
      picked.replace(/\/$/, ""),
    );
    await go("play/2027-era/");
    await shot("quiz");
    for (let i = 0; i < 5; i++) await click("Skip");
    await p
      .getByText("Pick at least one picture to discover your era.")
      .waitFor();
    await click("Play again");
    for (const [choice, name] of [
      ["Under a blanket", "Soft Life"],
      ["On an unfamiliar trail", "Adventure"],
      ["At a workshop", "Growth"],
      ["Behind a camera", "Creative"],
      ["Hosting brunch", "Main Character"],
      ["Walking with a friend", "Balance"],
    ]) {
      await click(choice);
      for (let i = 0; i < 4; i++) await click("Skip");
      await p.getByRole("heading", { name: name + " Era" }).waitFor();
      assert((await label()).includes(name + " Era"));
      assert.equal(await button("Share as text").count(), 0);
      assert.equal(await button("Copy text").count(), 0);
      await share("2027-era/");
      assert.equal(await p.evaluate(() => window.lastShare), "My-2027-era.png");
      const lettering = await p.locator("canvas").evaluate((c) => c.eraWords);
      const words = lettering.map(({ text }) => text).join(" ");
      const colours = lettering.map(({ colour }) => colour);
      assert.equal(new Set(colours.slice(0, 3)).size, 3, name);
      const normalize = (text) => text.toLowerCase().replace(/[:\s]/g, "");
      assert(normalize(words).includes(normalize(await label())), name);
      assert(words.includes("hellonewyear.pages.dev/play/2027-era/"));
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        click("Download PNG"),
      ]);
      const bytes = await readFile(await file.path());
      const meta = await sharp(bytes).metadata();
      assert.deepEqual(
        [meta.width, meta.height, meta.format],
        [1080, 1920, "png"],
      );
      const shared = await p.evaluate(async () => {
        const reader = new FileReader();
        const loaded = new Promise(
          (resolve) => (reader.onload = () => resolve(reader.result)),
        );
        reader.readAsDataURL(window.lastFile);
        return loaded;
      });
      assert(bytes.equals(Buffer.from(shared.split(",")[1], "base64")));
      if (name === "Main Character") await shot("era");
      await click("Play again");
    }
    await go("play/fortune/");
    await shot("fan");
    let last;
    for (const sign of ["Star", "Moon", "Sun"]) {
      await click(sign);
      const current = await label();
      assert(current.includes("JUST FOR FUN") && current.includes(sign));
      const message = current.split(". ")[1];
      assert.notEqual(message, last);
      last = message;
      if (sign === "Star") await shot("fortune");
      await share("fortune/");
      await p.waitForFunction(() => window.lastShare === "My-2027-fortune.png");
      await click("Draw another");
    }
    await go("play/party-games/");
    await shot("party");
    assert.equal(await button("New Year trivia").count(), 0);
    const openings = p.locator('button [id^="rule-"]');
    const initial = await openings.allTextContents();
    await click("Shuffle questions");
    const shuffled = await openings.allTextContents();
    assert.equal(shuffled.length, 3);
    assert(shuffled.every((question, i) => question !== initial[i]));
    await click("Most likely to");
    const firstAward = await p.locator(".result h2").innerText();
    assert.equal(
      firstAward.replace("Who is most likely to ", "Who would "),
      shuffled[2],
    );
    await p.locator("input").first().fill("Mia & Sam");
    await shot("round");
    await click("Next round");
    await click("Mia & Sam");
    for (let i = 1; i < 8; i++)
      await click(i === 7 ? "Finish round" : "Next round");
    const awards = await label();
    assert(
      awards.includes(
        firstAward.replace("Who is most likely to ", "").slice(0, -1),
      ),
    );
    assert.equal(awards.match(/Mia & Sam/g).length, 2);
    await share("party-games/#most-likely-to");
    await p.waitForFunction(
      () => window.lastShare === "Hello-2027-most-likely-to.png",
    );
    await click("Play again");
    for (let i = 0; i < 8; i++)
      await click(i === 7 ? "Finish round" : "Next round");
    assert.equal(await button("Share").count(), 0);
    await click("Other games");
    assert.equal(await button("Guess the memory").count(), 0);
    const memory = await openings.first().textContent();
    await click("2026 memory quiz");
    assert.equal(await p.locator(".result h2").textContent(), memory);
    await p.locator("textarea").fill("Soup");
    await click("Hide and pass");
    assert(!(await p.locator("main").innerText()).includes("Soup"));
    await click("Reveal answer");
    await click("Missed it");
    for (let i = 0; i < 3; i++) {
      await p.locator("textarea").fill("Test");
      await click("Hide and pass");
      await click("Reveal answer");
      await click("Got it");
    }
    await p.getByRole("heading", { name: "Guess the Memory" }).waitFor();
    await p.getByLabel(/Write a clue/).fill("Missed the last train");
    assert(await button("Hide and pass").isDisabled());
    await p.getByLabel(/Who was there/).fill("Kai");
    await click("Hide and pass");
    assert(!(await p.locator("main").innerText()).includes("Kai"));
    await p.getByText("Missed the last train").waitFor();
    await click("Reveal answer");
    await p.getByText("Kai", { exact: true }).waitFor();
    await click("Got it");
    await p.getByText("4 out of 5").waitFor();
    assert.match(await label(), /Guess the Memory/);
    assert.doesNotMatch(await label(), /Kai|Missed the last train/);
    await share("party-games/#2026-memory-quiz");
    await click("Other games");
    const pair = await openings.nth(1).textContent();
    await click("Would you rather");
    const options = await p.locator(".chip span").allTextContents();
    assert.equal(options.join("  /  "), pair);
    await p.locator(".chip").first().click();
    await p.getByText("Pass it on for the next vote.").waitFor();
    await click("Undo last vote");
    await shot("rather");
    for (let i = 0; i < 6; i++) {
      for (const option of await p.locator(".chip").all()) await option.click();
      await click(i === 5 ? "Finish round" : "Next round");
    }
    assert.equal((await label()).match(/Split vote/g).length, 6);
    await shot("results");
    await share("party-games/#would-you-rather");
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      click("Download PNG"),
    ]);
    const image = sharp(await download.path());
    const { width: w, height: h } = await image.metadata();
    assert.deepEqual([w, h], [1080, 1920]);
    if (process.env.SHOTS)
      await image.resize(450).toFile(process.env.SHOTS + "/poll.png");
    // Preserve seeded personal wish links even after retiring the recommendations.
    await go("saved/wishes/#wish=More%20adventure");
    await p.waitForFunction(() =>
      document.querySelector("textarea")?.value.includes("adventure"),
    );
    await p.waitForFunction(() => window.scrollY === 0);
    await shot("jar");
    await p.getByText("Your first wish goes here").waitFor();
    await p.locator("textarea").fill("My next adventure is a train ride");
    await click("Save wish");
    await button("Open wish 1").waitFor();
    await p.reload();
    await click("Open wish 1");
    assert((await label()).includes("My next adventure is a train ride"));
    await shot("wish");
    await click("Fold it back up");
    assert.equal(await p.locator("textarea").inputValue(), "");
    await p.close();
    console.log(
      "PASS",
      width,
      "spin, 6 eras, 3 signs, file sharing simulation, games, wish draft and persistence",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
