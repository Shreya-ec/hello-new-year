import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "chrome" });
const url =
  (process.env.BASE || "http://127.0.0.1:3177/") + "create/bucket-list/";
const categories = [
  "Travel",
  "Career",
  "Relationships",
  "Health",
  "Money",
  "Learning",
  "Experiences",
  "Personal growth",
];
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1366, 768],
  ]) {
    const phone = width < 500;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) => (phone ? btn(name).tap() : btn(name).click());
    const heading = (name) =>
      p.getByRole("heading", { name, exact: true }).waitFor();
    const saved = () =>
      p.getByText("Saved in this browser", { exact: true }).waitFor();
    const fill = (goal) => p.getByLabel("My wish", { exact: true }).fill(goal);
    await p.goto(url);
    await click("Travel");
    for (const name of categories) {
      await heading(name);
      await fill(name + " plan");
      await click("Add wish");
      await saved();
      const card = p.locator("main article");
      assert.equal(await card.count(), 1);
      assert.match(await card.innerText(), new RegExp(name + " plan"));
      assert.equal(await btn("Edit").count(), 0);
      assert.equal(await btn("All categories").count(), 0);
      assert(
        (await card.boundingBox()).y + (await card.boundingBox()).height <=
          (await btn("Next category").boundingBox()).y,
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.SHOTS && name === "Travel")
        await p.screenshot({
          path: process.env.SHOTS + "/travel" + width + ".png",
          fullPage: true,
        });
      await click("Next category");
    }
    await heading("Travel");
    await click("Next category");
    await heading("Career");
    await click("Back");
    await btn("Travel").waitFor();
    assert.equal(await p.locator("main article").count(), 8);
    await p.goForward();
    await heading("Career");
    await p.goBack();
    await btn("Travel").waitFor();
    await p.reload();
    await saved();
    for (const name of categories) {
      const card = p.locator("main article").filter({ has: btn(name) });
      assert.equal(await card.locator("li").innerText(), name + " plan");
    }
    await click("Travel");
    await click("Remove wish");
    await saved();
    assert.equal(await btn("Remove wish").count(), 0);
    await p.reload();
    await heading("Travel");
    await saved();
    assert.equal(await btn("Remove wish").count(), 0);
    await click("Back");
    await btn("Career").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "all eight categories, Next, Back, Forward, saved work, removal, reload",
    );
    await p.close();
  }
  const p = await browser.newPage();
  p.setDefaultTimeout(6000);
  await p.addInitScript(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
  });
  await p.goto(url);
  await p.getByRole("button", { name: "Travel", exact: true }).click();
  await p
    .getByRole("button", { name: "Ride a night train somewhere new" })
    .click();
  await p
    .getByText("Couldn’t save. Download your list before leaving.")
    .waitFor();
  assert.equal(await p.getByText("Saved in this browser", { exact: true }).count(), 0);
  assert(
    await p.getByRole("button", { name: "Download list PDF" }).isEnabled(),
  );
  console.log(
    "PASS failed save leaves the wish exportable and shows no saved confirmation",
  );
} finally {
  await browser.close();
}
