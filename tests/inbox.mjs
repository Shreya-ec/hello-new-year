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
        'import {onRequest} from "./inbox/functions/index.js"; export default {fetch(request,env){return onRequest({request,env})}}',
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
  for (const file of ["0001_feedback", "0002_inbox_sessions"]) {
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
  const cookie = await login();
  const view = await (await read(cookie)).text();
  assert.match(view, /&lt;private&gt;25/);
  assert.doesNotMatch(view, /<private>|&lt;private&gt;0</);
  assert.match(
    await (await read(cookie, "/?page=2")).text(),
    /&lt;private&gt;0</,
  );
  assert.equal((await send("action=logout", cookie)).status, 303);
  assert.equal((await read(cookie)).status, 303);
  const second = await login();
  await db.prepare("UPDATE inbox_sessions SET expires=0").run();
  assert.equal((await read(second)).status, 303);
  for (let i = 0; i < 8; i++) assert.equal((await send("key=no")).status, 401);
  assert.equal((await send("key=no")).status, 429);
});
