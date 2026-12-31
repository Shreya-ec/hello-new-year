import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const base = process.env.BASE || "http://127.0.0.1:3177/";
assert(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  for (const count of [40, 59, 100, 1]) {
    const width = count === 40 ? 390 : 320;
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width, height: width === 320 ? 568 : 844 },
      reducedMotion: count === 100 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(4500);
    p.on("pageerror", (error) => errors.push(error.message));
    const notes = Array.from({ length: count }, (_, i) => ({
      id: i.toString(16).padStart(32, "0"),
      sender: ["Anya", "Sam", "Riya"][i % 3],
      opened: count === 40 && i % 2 === 1 ? 1 : 0,
      body:
        i === 2 || count === 1
          ? "You made my year.\n".repeat(18).slice(0, 320)
          : [
              "More long drives, missed turns and the two of us getting every lyric wrong.",
              "Here’s to another year of chai breaks and terrible inside jokes.",
              "May 2027 be the year that trip makes it out of our group chat.",
            ][i % 3],
    }));
    const jar = {
      id: "a".repeat(32),
      name: "Shreya",
      count,
      paused: 0,
      sealed: false,
      opens: 0,
      notes,
    };
    const seen = [];
    await p.route("**/api/**", (r) => {
      const data = r.request().postDataJSON();
      if (data.action === "read") {
        seen.push(data.note);
        notes.find((n) => n.id === data.note).opened = 1;
      }
      return r.fulfill({
        json: data.action === "inbox" ? { jar } : { ok: true },
      });
    });
    const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
    const shot = async (name) => {
      await p.waitForTimeout(count === 100 ? 50 : 720);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/jar-" + name + ".png",
        });
    };
    await p.goto(base + "play/wish-jar/");
    await p.getByText("Shreya’s").waitFor();
    await shot("full" + count);
    if (count > 1) {
      // Check the actual text painted on the exported canvas, including unopened wishes.
      await p.evaluate(() => {
        window.painted = [];
        const original = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
          if (
            this.canvas.width === 2160 &&
            this.fillStyle === "#2b203f" &&
            this.font.includes("Caveat Variable")
          )
            window.painted.push(text);
          return original.call(this, text, ...args);
        };
      });
      await tap("Preview all wishes as a Story");
      const story = p.getByRole("dialog", { name: "Wish Jar Story" });
      const poster = story.getByRole("img");
      await poster.waitFor({ timeout: 15000 });
      await poster.evaluate((img) => img.decode());
      assert.equal(await poster.evaluate((img) => img.naturalWidth), 2160);
      assert.equal(await story.getByRole("img").count(), 1);
      const clean = (str) => str.replace(/\s/g, "");
      assert.equal(
        clean(await p.evaluate(() => window.painted.join(""))),
        clean(notes.map((n) => n.body).join("")),
      );
      await shot("collage" + count);
      await tap("Close Story");
      assert.equal(seen.length, 0);
    }
    const session = await p.context().newCDPSession(p);
    const reader = p.getByRole("dialog", { name: "Received wish" });
    const letter = reader.locator("[data-paper]:not([aria-hidden] *)");
    const progress = (i) =>
      reader.getByText(i + " of " + count, { exact: true }).waitFor();
    async function swipe(dx, dy = 0) {
      const box = await letter.boundingBox();
      const touch = (type, t) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints:
            t == null
              ? []
              : [
                  {
                    x: box.x + box.width / 2 + (t - 0.5) * dx,
                    y: box.y + box.height / 2 + (t - 0.5) * dy,
                  },
                ],
        });
      await touch("touchStart", 0);
      for (let i = 1; i <= 5; i++) await touch("touchMove", i / 5);
      await touch("touchEnd");
    }
    if (count === 1) {
      await tap("Open received wish 1, unread");
      await progress(1);
      await shot("long");
      await tap("Share this wish");
      await p.getByRole("img", { name: /Story preview/ }).waitFor();
      await shot("long-story");
    } else {
      await tap("View all wishes");
      const collection = p.getByRole("dialog", { name: "All wishes" });
      await collection.waitFor();
      await shot("list" + count);
      const rows = collection
        .getByRole("button")
        .filter({ hasText: /unopened wish|Anya|Riya|Sam/i });
      assert.equal(await rows.count(), count);
      assert.equal(seen.length, 0);
      await rows.first().tap();
      await progress(1);
      await shot("first" + count);
      await swipe(-135);
      await progress(2);
      assert.equal(seen[1], notes[count === 40 ? 2 : 1].id);
      if (count === 40) {
        await shot("second");
        await swipe(3, -130);
        await progress(2);
        await p.waitForFunction(
          () => document.querySelector("[data-current]")?.scrollTop > 0,
        );
      }
      await swipe(140);
      await progress(1);
      await tap("Next wish");
      await progress(2);
      await tap("Previous wish");
      await progress(1);
      await p.keyboard.press("ArrowRight");
      await progress(2);
      if (count === 100) {
        for (let i = 3; i <= 100; i++) {
          await tap("Next wish");
          await progress(i);
        }
        assert.equal(new Set(seen).size, 100);
        assert.equal(seen.length, 100);
        await tap("Done");
        await reader.waitFor({ state: "hidden" });
        await p.reload();
        await p.getByRole("button", { name: "Draw a wish" }).waitFor();
      } else {
        await reader.getByLabel("View all wishes").tap();
        await rows.last().tap();
        await progress(count);
        await reader.getByLabel("View all wishes").tap();
        assert(
          await rows.last().evaluate((el) => el.parentElement.scrollTop > 0),
        );
        await tap("Close collection");
      }
    }
    await p.close();
    console.log("PASS", count, "wishes");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
