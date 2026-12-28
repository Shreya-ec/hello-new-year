import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
const pairs = [
  ["stories", "reflect", ["figure img", "figcaption", ".btn"]],
  ["dream", "create", ["canvas", ".btn"]],
  ["traditions", "explore", ["canvas", "article", "article p", ".stamp img"]],
  [
    "play",
    "play",
    ['button[aria-label="Spin for a surprise"]', 'a[aria-label="Party Games"]'],
  ],
  ["celebrate", "midnight", ["select", ".digits", ".digits small"]],
];

async function appearance(root, selectors, heading) {
  await root.locator(heading).first().scrollIntoViewIfNeeded();
  await root.page().evaluate(() => document.fonts.ready);
  const result = [];
  for (const selector of [heading, ...selectors]) {
    const node = root.locator(selector).first();
    await node.waitFor();
    result.push(
      await node.evaluate((el) => {
        const s = getComputedStyle(el);
        const { x, width, height } = el.getBoundingClientRect();
        return {
          font: s.font,
          color: s.color,
          background: s.backgroundColor,
          radius: s.borderRadius,
          // The preview has three stamps and Explore has ten. Compare
          // their positions within their buttons.
          x: Math.round(
            x -
              (el.parentElement?.closest("button")?.getBoundingClientRect().x ??
                0),
          ),
          width: Math.round(width),
          height: Math.round(height),
          image: el.getAttribute("src"),
        };
      }),
    );
  }
  return result;
}

try {
  for (const width of [390, 820, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    const home = await context.newPage();
    const inner = await context.newPage();
    home.setDefaultTimeout(15000);
    inner.setDefaultTimeout(15000);
    await home.goto(base);
    await home.locator(".pageGrip").press("Enter");
    for (const [id, path, selectors] of pairs) {
      await inner.goto(base + path + "/");
      const shared =
        width === 390 && id === "traditions"
          ? selectors.filter((s) => s !== ".stamp img")
          : selectors;
      const expected = await appearance(inner.locator("main"), shared, "h1");
      const actual = await appearance(home.locator("#" + id), shared, "h2");
      assert.deepEqual(actual, expected);
      if (id === "dream") {
        // Homepage stationery is intentionally compact. Match destinations,
        // then check the responsive layout of the three samples.
        if (width === 390)
          await home
            .getByRole("button", { name: "Cards, letters & more" })
            .click();
        const boxes = [];
        for (const name of [
          "Bucket List",
          "Letter to Future Self",
          "Greeting Cards",
        ]) {
          const sample = home
            .locator("#dream")
            .getByRole("link", { name, exact: true });
          const original = inner
            .locator("main")
            .getByRole("link", { name, exact: true });
          assert.equal(
            await sample.getAttribute("href"),
            await original.getAttribute("href"),
          );
          const box = await sample.boundingBox();
          assert(
            box && box.height >= 44 && box.x >= 0 && box.x + box.width <= width,
          );
          if (width === 390) {
            const innerBox = await original.boundingBox();
            assert(innerBox && innerBox.height >= 44);
            assert.equal(innerBox.x, box.x, name + " stays in the same column");
            assert.equal(innerBox.width, box.width, name + " keeps its width");
          }
          boxes.push(box);
        }
        for (let i = 1; i < boxes.length; i++) {
          const prev = boxes[i - 1],
            curr = boxes[i];
          assert.equal(prev.y, curr.y, "Stationery stays in one row");
          assert(prev.x + prev.width <= curr.x, "Samples do not overlap");
        }
      }
      console.log("PASS matching layout and styles", path, width);
    }
    if (width === 390) {
      assert.equal(
        await home.locator("#traditions .stamp").first().isVisible(),
        false,
      );
      await home.getByRole("button", { name: "Previous destination" }).click();
    } else
      await home.getByRole("button", { name: "Japan", exact: true }).click();
    await home.getByRole("link", { name: "Explore all 10 traditions" }).click();
    await home.waitForURL("**/explore/#traditions-japan");
    await home.getByRole("heading", { name: "108 Chimes" }).waitFor();
    await context.close();
  }
} finally {
  await browser.close();
}
