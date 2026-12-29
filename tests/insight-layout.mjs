import { chromium } from "playwright-core";
import sharp from "sharp";
import assert from "node:assert/strict";
import { summarize, wrappedHTML } from "../lib/insight-report.mjs";
import { inboxHTML } from "../lib/inbox-view.mjs";
import { dayOf } from "../lib/insights-data.mjs";

// Synthetic fixtures only. Isolate the real inbox and all external traffic.
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 768, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: 812 },
      hasTouch: width < 500,
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.route("**/*", async (r) => {
      const q = new URL(r.request().url()).searchParams;
      const days = Array.from({ length: 7 }, (_, i) => ({
        day: dayOf(Date.now() - 86400000 * i),
        counters: JSON.stringify({
          visits: [40, 102, 84, 54, 27, 34, 11][i],
          open_home: 60,
          quick_home: 12,
          departure_home: 50,
          cover_closed: 8,
          cover_opened: 51,
          depth_25: 40,
          depth_75: 28,
          unfinished_board: 8,
          finished_board: 10,
          uploadFail_board: 1,
          repeat_home: 1,
          view_phone: 50,
          trouble_phone: 2,
          open_jar: 30,
          done_jar: 15,
          share_jar: 9,
          open_cards: 28,
          download_cards: 10,
          done_cards: 10,
          open_board: 19,
          open_rewind: 24,
          open_letter: 4,
          open_party: 12,
          theme_13: 2,
          category_0: 99,
          game_0: 3,
          tradition_3: 9,
          reach_reflect: 20,
          reach_world: 22,
          exit_home: 15,
          country_IN: 10,
          country_FR: 3,
          screen_phone: 12,
          screen_tablet: 4,
          screen_desktop: 5,
          ref_instagram: 12,
          ref_direct: 34,
          hour_21: 2,
          seconds: 1200,
          new: 26,
          return: 14,
        }),
      }));
      const report = summarize(
        [
          days,
          [{ jars: 17, filled: 14 }],
          [{ day: days[0].day, wishes: 24, opened: 18 }],
          [{ day: days[0].day, hearts: 12, notes: 2 }],
        ],
        q.get("range") || "7",
      );
      report.truth = {
        counts: [{ reason: "slow", total: 3 }],
        comments: [{ reason: "slow", comment: "long".repeat(99) }],
        page: 1,
      };
      const data = {
        turns: 244,
        respondents: 12,
        hearts: 11,
        notes: 1,
        messages: [{ note: "Test feedback", received: Date.now() }],
      };
      const nonce = "temporarytestonly";
      await r.fulfill({
        contentType: "text/html",
        headers: {
          "Content-Security-Policy":
            "default-src 'none'; style-src 'unsafe-inline'; img-src blob:; script-src 'nonce-" +
            nonce +
            "'",
        },
        body: q.has("report")
          ? wrappedHTML(report, nonce)
          : inboxHTML({ data, hosted: true, report }),
      });
    });
    await p.goto("https://inbox.test/");
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.SHOTS)
      await p.screenshot({
        path: process.env.SHOTS + "/insights" + width + ".png",
        fullPage: true,
      });
    await p.getByText("Today", { exact: true }).click();
    assert.match(await p.locator(".overview").innerText(), /40/);
    for (const detail of await p.locator("summary").all()) await detail.click();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.SHOTS)
      await p
        .locator("#truth")
        .screenshot({ path: process.env.SHOTS + "/truth" + width + ".png" });
    await p.getByText("Preview & download").click();
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      p.getByText("Download PNG").click(),
    ]);
    const png = sharp(await dl.path()),
      meta = await png.metadata();
    assert.deepEqual([meta.width, meta.height], [1080, 1350]);
    if (process.env.SHOTS && width === 390)
      await png.resize(390).toFile(process.env.SHOTS + "/wrapped.png");
    assert.deepEqual(errors, []);
    console.log("PASS", width, "filters, mobile layout, private Wrapped PNG");
    await p.close();
  }
} finally {
  await browser.close();
}
