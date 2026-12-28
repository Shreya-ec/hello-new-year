import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
const pairs = [
  ["stories", "reflect", ["figure img", "figcaption", ".btn"]],
  ["dream", "create", ["canvas", ".btn"]],
  ["traditions", "explore", ["canvas", "article", "article p"]],
  [
    "play",
    "play",
    ['button[aria-label^="Spin "]', 'a[aria-label="Party Games"]'],
  ],
  ["celebrate", "midnight", [".digits", ".digits small"]],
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
  for (const width of [390, 820, 1280, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 1280 ? 720 : 844 },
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
      const expected = await appearance(inner.locator("main"), selectors, "h1");
      const actual = await appearance(home.locator("#" + id), selectors, "h2");
      if (id === "stories" || id === "dream") {
        // The shorter homepage CTA labels share the studio and album button styles.
        const cta = actual.at(-1);
        assert(cta.height >= 44 && cta.x >= 0 && cta.x + cta.width <= width);
        if (id === "dream" && width === 390) {
          assert.equal(cta.width, 330);
          assert.equal(cta.x, (width - cta.width) / 2);
        }
        assert.deepEqual(cta, {
          ...expected.at(-1),
          width: cta.width,
          x: cta.x,
        });
        if (id === "stories") {
          // The shared scrapbook scales to sit beside a second invitation.
          assert.equal(actual[1].image, expected[1].image);
          assert.equal(actual[1].image, "/holi-nandgaon.webp");
          for (const [i, part] of actual.slice(0, -1).entries()) {
            assert.equal(part.color, expected[i].color);
            assert(part.width > 0 && part.height > 0 && part.width <= width);
          }
          const reflect = home.locator("#stories");
          assert.deepEqual(await reflect.locator("h2").allTextContents(), [
            "Rewind 2026",
            "Leave It in 2026",
          ]);
          const links = reflect.getByRole("link");
          assert.deepEqual(await links.allInnerTexts(), [
            "Revisit my year",
            "Let it go",
          ]);
          const revisit = await links.first().boundingBox();
          const release = await links.last().boundingBox();
          assert(
            release.height >= 44 &&
              release.x >= 0 &&
              release.x + release.width <= width,
          );
          if (width === 390) {
            assert(release.y > revisit.y + revisit.height);
          } else {
            assert(Math.abs(release.y - revisit.y) < 1);
            assert(release.x > revisit.x + revisit.width);
          }
        } else {
          assert.deepEqual(actual.slice(0, -1), expected.slice(0, -1));
        }
      } else if (id === "celebrate") {
        // The longer invitation uses smaller script. Both clocks keep the same legible digits.
        assert.equal(actual[0].color, expected[0].color);
        assert(actual[0].height > 0 && actual[0].width <= width);
        assert.deepEqual(actual.slice(1), expected.slice(1));
      } else if (id === "play") {
        assert.equal(actual[0].color, expected[0].color);
        assert(actual[1].width < expected[1].width, "Smaller homepage wheel");
        assert(actual[2].width > actual[1].width, "Games get more room");
        assert(actual[2].height >= 44);
        assert.equal(await home.locator("#play h3").count(), 3);
        assert.equal(
          await home.locator("#play a[href='#wish-jar']").count(),
          1,
        );
      } else if (id === "traditions") {
        // The homepage intentionally scales the globe and card to fit a shorter preview.
        for (const [i, part] of actual.entries()) {
          assert.equal(part.color, expected[i].color);
          assert.equal(part.background, expected[i].background);
          assert(part.width > 0 && part.width <= width);
        }
      } else assert.deepEqual(actual, expected);
      if (id === "dream") {
        const studio = home.locator("#dream");
        assert.equal(
          await studio.getByText("Also create", { exact: true }).count(),
          0,
        );
        if (width === 1280) {
          const overflow = await studio.evaluate(
            (el) =>
              el.getBoundingClientRect().height +
              parseFloat(getComputedStyle(el).scrollMarginTop) -
              innerHeight,
          );
          assert(
            overflow <= 0.5,
            "Create exceeds the laptop viewport by " + overflow + "px",
          );
        }
        const boxes = [];
        for (const name of [
          "Greeting Cards",
          "Letter to Future Self",
          "Bucket List",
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
          if (width === 390) {
            assert.equal(prev.x, curr.x);
            assert(
              prev.y + prev.height < curr.y,
              "Separate mobile tap targets",
            );
          } else {
            assert.equal(prev.y, curr.y, "Activities stay in one row");
            assert(prev.x + prev.width < curr.x, "Activities do not overlap");
          }
        }
      }
      console.log("PASS matching layout and styles", path, width);
    }
    assert.equal(await home.locator("#traditions .stamp").count(), 0);
    await home.getByRole("button", { name: "Previous destination" }).click();
    await home.getByRole("link", { name: "Explore all 10 traditions" }).click();
    await home.waitForURL("**/explore/#traditions-japan");
    await home.getByRole("heading", { name: "108 Chimes" }).waitFor();
    await context.close();
  }
} finally {
  await browser.close();
}
