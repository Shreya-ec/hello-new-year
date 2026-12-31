import assert from "node:assert/strict";
import { chromium, webkit } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
for (const engine of process.env.WEBKIT ? [chromium, webkit] : [chromium]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: "chrome" } : {},
  );
  try {
    for (const width of [320, 390, 1366]) {
      const mobile = width < 500;
      const p = await browser.newPage({
        viewport: { width, height: width === 320 ? 568 : 844 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      p.setDefaultTimeout(7800);
      const errors = [],
        requests = [];
      const shot = async (name) => {
        if (process.env.SHOTS)
          await p.screenshot({
            path: process.env.SHOTS + "/" + name + width + ".png",
          });
      };
      const button = (name) => p.getByRole("button", { name, exact: true });
      p.on("pageerror", (e) => errors.push(e.message));
      await p.route("**/api/feedback", (r) => {
        const body = r.request().postDataJSON();
        if (body.kind !== "truth") return r.fulfill({ status: 204 });
        requests.push(body);
        return requests.length === 1
          ? r.fulfill({ status: 503 })
          : r.continue();
      });
      await p.goto(base);
      await p.locator(".book:not([data-cover=initial])").waitFor();
      await p.locator(".pageGrip").press("Enter");
      await p.locator('.book[data-sheet="night"]').waitFor();
      await p
        .locator("#wish-jar")
        .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
      await p.waitForTimeout(450);
      const paper = p.locator("#jar-sample > span");
      const color = (el) =>
        el.evaluate((n) => getComputedStyle(n).backgroundColor);
      const starts = [],
        colors = new Set();
      for (const index of [0, 2, 4]) {
        const slip = p.locator('#wish-jar [data-slip="' + index + '"]');
        await slip.click();
        const fly = p.locator('#wish-jar [style*="--from-x"]');
        starts.push(
          await fly.evaluate((el) => el.style.getPropertyValue("--from-x")),
        );
        colors.add(await color(paper));
        assert.equal(
          await paper.evaluate((el) => el.getAnimations().length > 0),
          true,
        );
        await p.waitForTimeout(820);
      }
      assert.equal(colors.size, 3);
      assert.equal(new Set(starts).size, 3);
      await shot("new-jar");
      await p.emulateMedia({ reducedMotion: "reduce" });
      const repeated = new Set();
      for (let i = 0; i < 5; i++) {
        await p.locator('#wish-jar [data-slip="1"]').click();
        repeated.add(await color(paper));
      }
      assert.equal(repeated.size, 5);
      await button("Read another wish").click();
      assert.equal(await paper.evaluate((el) => el.getAnimations().length), 0);
      const checkLinks = async (label) => {
        const note = await button("Send me a note").boundingBox();
        const honest = await button(label).boundingBox();
        assert.equal(note.y, honest.y);
        assert(note.x + note.width < honest.x);
        assert(honest.x + honest.width <= width);
        assert.equal(note.height, honest.height);
        assert(note.height >= 44 && note.height < 50);
      };
      await checkLinks("Be honest");
      await button("Be honest").click();
      const dialog = p.getByRole("dialog", {
        name: "What didn’t work for you?",
      });
      await dialog.waitFor();
      await dialog.getByText("Let me explain…").click();
      assert(await button("Send feedback").isDisabled());
      await dialog.getByText("Too confusing").click();
      assert(await button("Send feedback").isEnabled());
      assert(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
      await shot("honest-form");
      await dialog.locator("textarea").fill("Test feedback");
      await button("Send feedback").click();
      await dialog.getByRole("alert").waitFor();
      assert.equal(
        await dialog.locator("textarea").inputValue(),
        "Test feedback",
      );
      await button("Send feedback").click();
      await p.getByText("Thanks for being honest.", { exact: true }).waitFor();
      assert.deepEqual(requests[0], requests[1]);
      assert.deepEqual(Object.keys(requests[0]).sort(), [
        "id",
        "kind",
        "reason",
        "text",
      ]);
      assert.equal(requests[0].reason, "confusing");
      await button("Done").click();
      await checkLinks("Feedback sent");
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await p.goto(base + "play/wish-jar/");
      await button("Open a sample wish").click();
      const letter = p.locator("dialog[open] [data-paper]");
      const first = await color(letter);
      await button("Read another wish").click();
      assert.notEqual(first, await color(letter));
      await p.waitForTimeout(680);
      await shot("letter");
      await button("Close sample").click();
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        engine.name(),
        width,
        "jar origin, colour, motion preference, anonymous feedback retry, sample",
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
