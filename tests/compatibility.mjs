import { expectSharePreview } from "./share-preview.mjs";
import { chromium, webkit, firefox } from "playwright-core";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import sharp from "sharp";
const base = process.env.BASE || "http://127.0.0.1:3177/";
const engines = { webkit, firefox, chrome: chromium };
const failures = [];
for (const name of (process.env.ENGINES || "chrome,webkit,firefox").split(
  ",",
)) {
  const browser = await engines[name].launch(
    name === "chrome" ? { channel: "chrome" } : {},
  );
  try {
    for (const mobile of name === "firefox" ? [false] : [false, true]) {
      const viewport = mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 800 };
      const p = await browser.newPage({
        viewport,
        hasTouch: mobile,
        ...(mobile ? { isMobile: true } : {}),
        timezoneId: "Asia/Kathmandu",
        reducedMotion: mobile ? "reduce" : "no-preference",
      });
      const id = name + " " + browser.version() + " " + viewport.width;
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push([r.status(), r.url()]);
      });
      p.setDefaultTimeout(12000);
      try {
        const btn = (name) => p.getByRole("button", { name, exact: true });
        const press = async (name) =>
          mobile ? btn(name).tap() : btn(name).click();
        const go = async (path) => {
          const result = await p.goto(base + path);
          assert.equal(result.status(), 200);
          await p.evaluate(() => document.fonts.ready);
          await p.waitForTimeout(400);
        };
        const exportFile = async (name, w, h) => {
          const [file] = await Promise.all([
            p.waitForEvent("download"),
            press(name),
          ]);
          const buffer = await readFile(await file.path());
          if (w) {
            const meta = await sharp(buffer).metadata();
            assert.deepEqual(
              [meta.format, meta.width, meta.height],
              ["png", w, h],
            );
          } else assert.equal(buffer.subarray(0, 4).toString(), "%PDF");
        };
        await p.clock.setFixedTime(new Date("2026-12-31T18:14:59.750Z"));
        await go("");
        if (mobile) {
          const [x, y] = await p
            .locator(".gripFocus")
            .evaluate((el) => [
              (parseFloat(el.style.left) * innerWidth) / 100,
              (parseFloat(el.style.top) * innerHeight) / 100,
            ]);
          await p.touchscreen.tap(x + 4, y);
        } else await p.locator(".pageGrip").press("Enter");
        await p.locator('[data-sheet="night"]').waitFor();
        assert.equal(
          await p.locator(".nextSheet .digits div").last().textContent(),
          "01Seconds",
        );
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        if (mobile) await go("explore/");
        await p.locator(".stamp img").first().scrollIntoViewIfNeeded();
        await p.waitForFunction(() =>
          Array.from(document.querySelectorAll(".stamp img")).every(
            (i) => i.naturalWidth > 0,
          ),
        );
        const stamp = await p
          .locator(".stamp img")
          .first()
          .evaluate((i) => i.currentSrc.split("/").pop());
        console.log(id, "PASS turn, local timezone, stamps", stamp);
        await go("midnight/");
        const input = p.locator("textarea");
        await press("Make a wish");
        await input.fill("Still private");
        await press("Celebration card");
        await p.locator("main input").fill("Ari");
        await p.reload();
        await p.getByRole("timer").waitFor();
        await press("Make a wish");
        assert.equal(await input.inputValue(), "Still private");
        await press("Add a wish");
        await p.getByText("Wish saved in Saved Work").waitFor();
        await press("Celebration card");
        assert.equal(await p.locator("main input").inputValue(), "Ari");
        await p.clock.setFixedTime(new Date("2026-12-31T18:15:00Z"));
        await p.locator(".celebrate, [data-done=true]").first().waitFor();
        await p.getByText("Happy New Year!").waitFor();
        await exportFile("Download PNG", 1200, 1500);
        await p.evaluate(() => {
          Object.defineProperty(navigator, "clipboard", {
            value: undefined,
            configurable: true,
          });
          Object.defineProperty(navigator, "canShare", {
            value: () => false,
            configurable: true,
          });
        });
        await expectSharePreview(
          p,
          p.getByRole("button", { name: "Share", exact: true }),
        );
        await press("Copy text");
        const field = p.getByRole("dialog").getByRole("textbox");
        assert.match(await field.inputValue(), /Ari/);
        assert.doesNotMatch(await field.inputValue(), /Still private/);
        await p.keyboard.press("Escape");
        await p.getByRole("dialog").waitFor({ state: "hidden" });
        await p.locator("main input").waitFor();
        await go("saved/wishes/");
        await press("Open wish 1");
        assert.match(
          await p.locator("canvas").getAttribute("aria-label"),
          /Still private/,
        );
        console.log(
          id,
          "PASS IndexedDB, rollover, download, clipboard + share fallback",
        );
        await go("explore/");
        await exportFile("Download", 1080, 1920);
        await press("Next destination");
        await p
          .getByRole("heading", {
            name: "New Year traditions in Colombia",
            exact: true,
          })
          .waitFor();
        await exportFile("Download", 1080, 1920);
        await go("create/future-self/");
        await input.fill("A local letter");
        await exportFile("Download letter PDF");
        await go("create/vision-board/");
        await press("Adventure");
        await p.locator("canvas[aria-label='Vision board']").waitFor();
        await press("Add text");
        await p.getByLabel("Text", { exact: true }).fill("New beginnings");
        await p.getByText("Saved in this browser", { exact: true }).waitFor();
        await p.reload();
        await press("Continue my board");
        await press("Edit");
        const picker = p.getByLabel("Edit a piece", { exact: true });
        const selected = await picker
          .locator("option")
          .filter({ hasText: "New beginnings" })
          .getAttribute("value");
        await picker.selectOption(selected);
        assert.equal(
          await p.getByLabel("Text", { exact: true }).inputValue(),
          "New beginnings",
        );
        assert.deepEqual(errors, []);
        console.log(id, "PASS poster, PDF, editor and saved board");
      } catch (e) {
        console.error("FAILED", id, e.message.slice(0, 520), errors);
        failures.push(id);
        if (process.env.D)
          await p
            .screenshot({
              path: process.env.D + "/" + name + viewport.width + ".png",
            })
            .catch(() => {});
      }
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
assert.deepEqual(failures, []);
