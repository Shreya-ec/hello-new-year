// Run with node tests/inbox.mjs using Wrangler's local Workers runtime.
// The test uses a throwaway D1 and never reads the production inbox key.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { buildSync } from "esbuild";

test("Private inbox isolates visitor messages and revokes sessions", async (t) => {
  const origin = "https://hellonewyear-inbox.pages.dev";
  const key = randomBytes(18).toString("hex").toUpperCase();
  const { outputFiles } = buildSync({
    stdin: {
      contents:
        'import {onRequest} from "./inbox/functions/index.js"; import {onRequest as feedback} from "./functions/api/feedback.js"; export default {fetch(request,env){return (new URL(request.url).pathname==="/api/feedback"?feedback:onRequest)({request,env})}}',
      resolveDir: process.cwd(),
    },
    write: false,
    bundle: true,
    format: "esm",
  });
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      cf: false,
      logRequests: false,
      modules: true,
      script: outputFiles[0].text,
      compatibilityDate: "2026-06-01",
      d1Databases: ["DB"],
      bindings: {
        INBOX_KEY_HASH: createHash("sha256").update(key).digest("hex"),
      },
    }),
  );

  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  for (const file of [
    "0001_feedback",
    "0002_inbox_sessions",
    "0003_wish_jars",
    "0004_insights",
    "0005_truth",
  ]) {
    const sql = readFileSync("migrations/" + file + ".sql", "utf8");
    for (const statement of sql.split(";").filter((s) => s.trim()))
      await db.prepare(statement).run();
  }
  await db.batch(
    Array.from({ length: 26 }, (_, i) =>
      db
        .prepare("INSERT INTO feedback VALUES(?,?,?,?)")
        .bind(String(i), "user", "<private>" + i, i),
    ),
  );
  const send = (body, cookie = "", from = origin) =>
    mf.dispatchFetch(origin + "/", {
      method: "POST",
      redirect: "manual",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        origin: from,
        cookie,
      },
      body,
    });
  const read = (cookie = "", path = "/") =>
    mf.dispatchFetch(origin + path, {
      headers: { cookie },
      redirect: "manual",
    });
  const login = async () => {
    const r = await send("key=" + key.toLowerCase());
    assert.equal(r.status, 303);
    const cookie = r.headers.get("set-cookie");
    assert.match(
      cookie,
      /Max-Age=43200; Secure; HttpOnly; Path=\/; SameSite=Strict/,
    );
    return cookie.split(";")[0];
  };
  const welcome = await read();
  assert.match(welcome.headers.get("cache-control"), /no-store/);
  assert.doesNotMatch(await welcome.text(), /private&gt;|Page turns/);
  assert.equal((await send("key=fake")).status, 401);
  assert.equal(
    (await send("key=" + key, "", "https://example.org")).status,
    403,
  );
  assert.equal(
    (await mf.dispatchFetch("https://preview.hellonewyear-inbox.pages.dev/"))
      .status,
    404,
  );
  const site = "https://hellonewyear.pages.dev";
  const record = (counts, headers = {}) =>
    mf.dispatchFetch(site + "/api/feedback", {
      method: "POST",
      headers: { origin: site, "content-type": "application/json", ...headers },
      body: JSON.stringify({ kind: "metrics", counts }),
    });
  const event = {
    visit_new_phone_instagram: 1,
    open_bucket: 1,
    category_0: 1,
    seconds: 15,
  };
  assert.equal((await record({ privateText: "PRIVATE" })).status, 400);
  assert.equal((await record({ category_0: 150 })).status, 400);
  assert.equal(
    (await record(event, { origin: "https://example.org" })).status,
    403,
  );
  assert.equal((await record(event, { "sec-gpc": "1" })).status, 204);
  assert.equal((await record(event)).status, 204);
  assert.equal((await record({ category_0: 1, seconds: 1 })).status, 204);
  const row = await db.prepare("SELECT counters FROM insights_daily").first();
  const counters = JSON.parse(row.counters);
  assert.equal(counters.visits, 1);
  assert.equal(counters.category_0, 2);
  assert.equal(counters.seconds, 16);
  await db
    .prepare("INSERT INTO wish_jars VALUES(?,?,?,?,?)")
    .bind("secret-id", "PRIVATE", "SECRET-RECOVERY", 0, 0)
    .run();
  await db
    .prepare("INSERT INTO jar_notes VALUES(?,?,?,?,?,?)")
    .bind(
      "private-id",
      "secret-id",
      "HIDDEN-WISH",
      "SENDER-NAME",
      Date.now(),
      1,
    )
    .run();
  assert.doesNotMatch(
    await (await read("", "/?report=wrapped")).text(),
    /Developer insights|<svg|wishes received/,
  );
  const submit = (data) =>
    mf.dispatchFetch(site + "/api/feedback", {
      method: "POST",
      headers: { origin: site, "content-type": "application/json" },
      body: JSON.stringify(data),
    });
  const truth = {
    kind: "truth",
    reason: "slow",
    id: "1".repeat(32),
    text: "<private critique>",
  };
  for (const invalid of [
    { reason: "visitor" },
    { reason: "other", text: " " },
    { text: "x".repeat(401) },
    { visitor: "x" },
    { id: "bad" },
  ])
    assert.equal((await submit({ ...truth, ...invalid })).status, 400);
  assert.equal((await submit(truth)).status, 204);
  assert.equal((await submit(truth)).status, 204);
  assert.equal(
    (await db.prepare("SELECT count(*) AS n FROM honest_feedback").first()).n,
    1,
  );
  assert.equal(
    (await submit({ ...truth, id: "2".repeat(32), reason: "broken", text: "" }))
      .status,
    204,
  );
  assert.equal(
    (
      await record({
        repeat_board: 1,
        trouble_phone: 1,
        unfinished_board: 1,
        view_phone: 1,
        quick_home: 1,
        departure_home: 1,
        cover_closed: 1,
      })
    ).status,
    204,
  );
  assert.equal((await record({ repeat_unknown: 1 })).status, 400);
  assert.doesNotMatch(
    await (await read("", "/?comments=1")).text(),
    /critique|The Brutal Truth/,
  );
  const cookie = await login();
  const view = await (await read(cookie)).text();
  assert.match(view, /Developer insights/);
  assert.match(view, /The Brutal Truth/);
  assert.match(view, /2 anonymous responses/);
  assert.match(view, /&lt;private critique&gt;/);
  assert.match(view, /Something broke/);
  assert.doesNotMatch(
    view,
    /<private critique>|11111111111111111111111111111111/,
  );
  await db.prepare("UPDATE honest_feedback SET day='2020-01-01'").run();
  assert.doesNotMatch(
    await (await read(cookie, "/?range=1")).text(),
    /critique/,
  );
  assert.match(await (await read(cookie, "/?range=all")).text(), /critique/);
  assert.match(view, /Bucket List/);
  assert.match(view, /Instagram/);
  assert.match(view, /Travel/);
  assert.match(view, /100%/);
  assert.doesNotMatch(
    view,
    /HIDDEN-WISH|SECRET-RECOVERY|SENDER-NAME|secret-id|PRIVATE/,
  );
  const exported = await read(cookie, "/?report=wrapped&range=all");
  assert.match(exported.headers.get("cache-control"), /no-store/);
  assert.match(
    exported.headers.get("content-security-policy"),
    /script-src 'nonce-/,
  );
  const card = await exported.text();
  assert.match(card, /Download PNG/);
  assert.doesNotMatch(
    card,
    /critique|The Brutal Truth|private|HIDDEN-WISH|SECRET-RECOVERY|SENDER-NAME|secret-id|PRIVATE/,
  );
  assert.match(view, /&lt;private&gt;25/);
  assert.doesNotMatch(view, /<private>|&lt;private&gt;0</);
  assert.match(
    await (await read(cookie, "/?page=2")).text(),
    /&lt;private&gt;0</,
  );
  assert.equal((await send("action=logout", cookie)).status, 303);
  assert.equal((await read(cookie)).status, 303);
  assert.equal((await read(cookie, "/?report=wrapped")).status, 303);
  const second = await login();
  await db.prepare("UPDATE inbox_sessions SET expires=0").run();
  assert.equal((await read(second)).status, 303);
  for (let i = 0; i < 8; i++) assert.equal((await send("key=no")).status, 401);
  assert.equal((await send("key=no")).status, 429);
});
