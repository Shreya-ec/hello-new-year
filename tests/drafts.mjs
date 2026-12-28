import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const profile = await mkdtemp(join(tmpdir(), "hello-midnight-"));
const base = process.env.BASE || "http://127.0.0.1:3177/";
const errors = [];
const secret = "Private draft 8472";
let context;
async function launch() {
  context = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    reducedMotion: "reduce",
  });
  const p = context.pages()[0] ?? (await context.newPage());
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.url().includes("8472") || r.postData()?.includes("8472"))
      errors.push("Draft in request");
  });
  await p.clock.setFixedTime(new Date("2026-12-10T16:00Z"));
  await p.goto(base + "midnight/");
  await p.getByRole("timer").waitFor();
  return p;
}
let page;
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const wish = () => page.getByLabel("Add a wish", { exact: true }).first();
const sign = () => page.locator("main input");
const record = (key, value) =>
  page.evaluate(
    ([key, value]) =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open("hello-2027");
        r.onsuccess = () => {
          const tx = r.result.transaction("projects", "readwrite"),
            store = tx.objectStore("projects");
          if (value !== undefined) store.put(value, key);
          const result = store.get(key);
          tx.oncomplete = () => {
            r.result.close();
            resolve(result.result);
          };
          tx.onabort = () => reject(tx.error);
        };
        r.onerror = () => reject(r.error);
      }),
    [key, value],
  );
const wd = "midnight-wish-draft",
  sd = "midnight-signature-draft";
try {
  page = await launch();
  await record("wishes", ["Existing wish"]);
  await record("letter", { text: "keep", date: "", open: "" });
  await click("Make a wish");
  await wish().fill(secret);
  await page.reload();
  await click("Make a wish");
  await page.waitForFunction(
    (t) => document.querySelector("textarea")?.value === t,
    secret,
  );
  await wish().evaluate((el) => {
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  });
  await wish().pressSequentially(" revised");
  await click("Celebration card");
  await sign().fill("S. 8472");
  assert.equal(await record(wd), secret + " revised");
  assert.equal(await record(sd), "S. 8472");
  assert.deepEqual(await record("wishes"), ["Existing wish"]);
  await context.close();
  page = await launch();
  await click("Celebration card");
  assert.equal(await sign().inputValue(), "S. 8472");
  assert(
    !(await page.locator("canvas").getAttribute("aria-label")).includes(secret),
  );
  await click("Make a wish");
  assert.equal(await wish().inputValue(), secret + " revised");
  console.log(
    "PASS immediate refresh, rapid edits, profile restart, separate signature and existing jar",
  );
  await record("wishes", { malformed: true });
  await click("Add a wish");
  await page.getByText(/Could not save your wish/).waitFor();
  assert.equal(await wish().inputValue(), secret + " revised");
  assert.equal(await record(wd), secret + " revised");
  assert.deepEqual(await record("wishes"), { malformed: true });
  await record("wishes", ["Existing wish", "Another tab"]);
  await click("Add a wish");
  await page.getByText(/Wish saved in Saved Work/).waitFor();
  assert.equal(await record(wd), undefined);
  assert.equal(await record(sd), "S. 8472");
  assert.deepEqual(await record("wishes"), [
    "Existing wish",
    "Another tab",
    secret + " revised",
  ]);
  await page.reload();
  await click("Make a wish");
  assert.equal(await wish().inputValue(), "");
  await wish().fill("Erase me");
  await wish().fill("");
  await click("Celebration card");
  await sign().fill("");
  assert.equal(await record(sd), undefined);
  assert.equal(await record(wd), undefined);
  assert.equal((await record("letter")).text, "keep");
  console.log(
    "PASS rollback, single transaction, no duplicate, explicit clear and unrelated project",
  );
  await record(sd, 42);
  await record(wd, { bad: true });
  await page.reload();
  await click("Make a wish");
  assert.equal(await wish().inputValue(), "");
  await click("Celebration card");
  assert.equal(await sign().inputValue(), "");
  await sign().fill("Remove on request");
  await click("Make a wish");
  await wish().fill(secret);
  await click("Privacy & saved work");
  await click("Clear all work");
  await Promise.all([page.waitForEvent("load"), click("Permanently clear")]);
  await page.getByRole("timer").waitFor();
  assert.equal(await record(sd), undefined);
  assert.equal(await record(wd), undefined);
  await page.addInitScript(() => {
    for (const name of ["indexedDB", "localStorage"])
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException("Denied", "SecurityError");
        },
      });
  });
  await page.reload();
  await click("Make a wish");
  await wish().fill(secret);
  await page.getByText(/Draft not saved/).waitFor();
  await click("Celebration card");
  await sign().fill("Still here");
  await click("Make a wish");
  await click("Add a wish");
  await page.getByText(/Could not save your wish/).waitFor();
  assert.equal(await wish().inputValue(), secret);
  await click("Celebration card");
  assert.equal(await sign().inputValue(), "Still here");
  assert.deepEqual(errors, []);
  console.log(
    "PASS malformed drafts, clear-all, denied storage, no private content in requests",
  );
} finally {
  await context?.close();
  await rm(profile, { recursive: true, force: true });
}
