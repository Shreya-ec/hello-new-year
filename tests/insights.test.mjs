import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  dayOf,
  metricsStatement,
  aggregateSQL,
} from "../lib/insights-data.mjs";
import { summarize, reportHTML } from "../lib/insight-report.mjs";

test("Daily aggregates separate traffic from retained wishes across India midnight", () => {
  const db = new DatabaseSync(":memory:");
  for (const name of ["0001_feedback", "0003_wish_jars", "0004_insights"])
    db.exec(readFileSync("migrations/" + name + ".sql", "utf8"));
  const adapter = {
    prepare: (sql) => ({
      bind: (...args) => ({ run: () => db.prepare(sql).run(...args) }),
    }),
  };
  const midnight = Date.parse("2026-12-31T18:30:00Z");
  const record = (counts, at = midnight) =>
    metricsStatement(adapter, { kind: "metrics", counts }, "IN", at);
  const report = (range) =>
    summarize(
      aggregateSQL.map((sql) => db.prepare(sql).all()),
      range,
      midnight,
    );
  assert.match(reportHTML(report("1")), /Waiting for visits/);
  assert.equal(dayOf(midnight), "2027-01-01");
  assert.equal(record({ visit_new_phone_private: 1 }), null);
  assert.equal(record({ open_jar: "a name" }), null);
  assert.equal(record({ open_jar: -1 }), null);
  assert.equal(record({ category_8: 1 }), null);
  assert.equal(
    record({ visit_new_phone_google: 1, visit_return_phone_google: 1 }),
    null,
  );
  record({ visit_new_phone_instagram: 1, open_jar: 1 }, midnight - 1).run();
  record({ visit_return_tablet_whatsapp: 1, open_cards: 1, theme_13: 1 }).run();
  record({
    open_cards: 2,
    seconds: 45,
    share_cards: 1,
    download_cards: 1,
  }).run();
  db.exec(
    "INSERT INTO wish_jars VALUES ('a','n','r',0,0),('b','other','r2',0,0)",
  );
  db.prepare(
    "INSERT INTO jar_notes VALUES('id','b','PRIVATE TEXT','PRIVATE NAME',?,1)",
  ).run(midnight - 1);
  const today = report("1"),
    week = report("7");
  assert.equal(today.count("visits"), 1);
  assert.equal(today.count("return"), 1);
  assert.equal(today.count("open_cards"), 3);
  assert.equal(today.sum("share"), 1);
  assert.equal(today.hours[0][0], "00:00");
  assert.equal(today.wishes, 0);
  assert.equal(today.totalWishes, 1);
  assert.equal(week.opened, 1);
  assert.equal(week.jars, 2);
  assert.equal(week.filled, 1);
  assert.equal(week.count("visits"), 2);
  assert.equal(week.count("country_IN"), 2);
  assert.equal(week.best, "2026-12-31");
  assert.doesNotMatch(reportHTML(week), /PRIVATE NAME|PRIVATE TEXT/);
  db.close();
});

import vm from "node:vm";
import { buildSync } from "esbuild";

test("Client sends only predefined counters and respects hidden tabs and opt-out", async () => {
  const { outputFiles } = buildSync({
    entryPoints: ["lib/insights.ts"],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "metrics",
    platform: "browser",
  });
  const events = new EventTarget(),
    storage = new Map(),
    requests = [];
  const win = Object.assign(events, {
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
  });
  const document = Object.assign(new EventTarget(), {
    hidden: false,
    referrer: "https://referrer.test/PRIVATE",
  });
  let now = 1700000000000,
    ms = 0;
  const env = {
    window: win,
    document,
    navigator: {},
    innerWidth: 390,
    performance: {
      now: () => ms,
      getEntriesByType: () => [{ domInteractive: 1450 }],
    },
    Date: { now: () => now },
    location: {
      hostname: "hellonewyear.pages.dev",
      search: "?utm_source=instagram&secret=PRIVATE",
      hash: "#jar/PRIVATE",
    },
    localStorage: {
      setItem: (k, v) => storage.set(k, v),
      removeItem: (k) => storage.delete(k),
      getItem: (k) => storage.get(k) ?? null,
    },
    URL,
    URLSearchParams,
    AbortController,
    setTimeout,
    clearTimeout,
    clearInterval,
    fetch: async (path, options) => {
      assert.equal(path, "/api/feedback");
      assert.equal(options.credentials, "omit");
      assert.equal(options.referrerPolicy, "no-referrer");
      requests.push(JSON.parse(options.body));
      return { status: 204 };
    },
  };
  vm.runInNewContext(outputFiles[0].text, env);
  const { observePage, insight, setOptOut } = env.metrics;
  const close = observePage("/create/bucket-list/");
  insight("category", 0);
  insight("done");
  ms = 3500;
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  assert.deepEqual(requests, [
    {
      kind: "metrics",
      counts: {
        view_phone: 1,
        visit_new_phone_instagram: 1,
        ready: 15,
        open_bucket: 1,
        category_0: 1,
        done_bucket: 1,
        seconds: 3,
        exit_bucket: 1,
      },
    },
  ]);
  ms += 95000;
  close();
  assert.deepEqual(requests[1].counts, { finished_bucket: 1 });
  document.hidden = false;
  const close2 = observePage("/create/greeting");
  insight("theme", 5);
  insight("share");
  close2();
  assert.deepEqual(requests[2].counts, {
    view_phone: 1,
    open_cards: 1,
    theme_5: 1,
    share_cards: 1,
  });
  now += 31 * 60000;
  const close3 = observePage("/play/wish-jar");
  close3();
  assert.equal(requests[3].counts.visit_return_phone_instagram, 1);
  assert(!JSON.stringify(requests).includes("PRIVATE"));
  const close4 = observePage("/play/party-games");
  setOptOut(true);
  close4();
  assert.equal(requests.length, 4);
  assert.equal(observePage("/"), undefined);
  setOptOut(false);
  env.navigator.globalPrivacyControl = true;
  assert.equal(observePage("/"), undefined);
  assert.equal(storage.size, 0);
  env.navigator.globalPrivacyControl = false;
  document.querySelector = () => ({ getAttribute: () => "day" });
  const finishHome = observePage("/");
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  assert(!requests.at(-1).counts.quick_home);
  events.dispatchEvent(new Event("pagehide"));
  finishHome();
  assert.deepEqual(requests.at(-1).counts, {
    departure_home: 1,
    quick_home: 1,
    cover_closed: 1,
  });
  document.hidden = false;
  document.documentElement = { scrollHeight: 1800 };
  env.innerHeight = 800;
  env.scrollY = 780;
  const finish2 = observePage("/");
  insight("turned");
  finish2();
  const home = requests.at(-1).counts;
  assert.equal(home.cover_opened, 1);
  assert.equal(home.depth_75, 1);
  assert(!home.depth_100 && !home.quick_home);
  env.Element = class {
    closest(s) {
      return s === "main" || s.startsWith("button,[") ? this : null;
    }
  };
  const finish3 = observePage("/create/vision-board/");
  const el = new env.Element();
  for (let i = 0; i < 4; i++) {
    const click = new Event("click");
    Object.defineProperties(click, {
      target: { value: el },
      detail: { value: 1 },
    });
    document.dispatchEvent(click);
    ms += 100;
  }
  insight("uploadFail");
  insight("shareFail");
  insight("exportFail");
  ms += 6000;
  events.dispatchEvent(new Event("pagehide"));
  finish3();
  const final = requests.at(-1).counts;
  assert.equal(final.trouble_phone, 1);
  assert.equal(final.repeat_board, 1);
  assert.equal(final.unfinished_board, 1);
  assert.equal(final.uploadFail_board, 1);
  assert.equal(final.exportFail_board, 1);
  assert.equal(final.shareFail_board, 1);
  assert(!final.quick_board);
  assert(!JSON.stringify(requests).includes("PRIVATE"));
});
