import test from "node:test";
import assert from "node:assert/strict";
import { jarDatabase } from "../scripts/jar.mjs";
import { jarRequest } from "../lib/jar-api.mjs";

const midnight = Date.parse("2026-12-31T18:30:00Z");
function fixture(t) {
  const store = jarDatabase(":memory:");
  t.after(store.close);
  return async (data, cookie = "", time = midnight - 1000, status = 200) => {
    const result = await jarRequest(
      new Request("https://example.test/api/jar", {
        method: "POST",
        headers: {
          cookie,
          origin: "https://example.test",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      }),
      store,
      t.name,
      time,
    );
    const json = await result.json();
    assert.equal(result.status, status, json.error);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    const set = result.headers.get("set-cookie");
    if (set)
      assert.match(
        set,
        /HttpOnly; SameSite=Strict; Path=\/api\/jar; Max-Age=\d+; Secure/,
      );
    return { ...json, cookie: set?.split(";")[0] };
  };
}
const note = {
  action: "send",
  body: "Another sunrise in the hills",
  sender: "Jo",
  note: "b".repeat(32),
};
test("Invitation is write-only, duplicate sends count once, seal opens at local midnight", async (t) => {
  const post = fixture(t);
  const owner = await post({
    action: "create",
    name: "Ari",
    zone: "Asia/Kolkata",
  });
  const { id } = (await post({ action: "inbox" }, owner.cookie)).jar;
  const invite = await post({ action: "invite", id });
  assert.deepEqual(
    Object.keys(invite).sort(),
    ["name", "key", "cookie"].sort(),
  );
  assert.equal(invite.name, "Ari");
  assert.equal((await post({ action: "inbox", id })).jar, null);
  await post({ ...note, id });
  await post({ ...note, id });
  const { jar } = await post({ action: "inbox" }, owner.cookie, midnight - 1);
  assert.equal(jar.count, 1);
  assert.equal(jar.opens, midnight);
  assert.deepEqual(jar.notes, []);
  await post(
    { action: "read", id, note: note.note },
    owner.cookie,
    midnight - 1,
    403,
  );
  const open = (await post({ action: "inbox" }, owner.cookie, midnight)).jar;
  assert.equal(open.notes[0].body, note.body);
  assert.equal(open.notes[0].opened, 0);
  await post({ action: "remove", id, note: note.note }, "", midnight, 403);
  await post({ action: "deleteJar", id }, "", midnight, 403);
  await post({ action: "read", id, note: note.note }, owner.cookie, midnight);
  assert.equal(
    (await post({ action: "inbox" }, owner.cookie, midnight)).jar.notes[0]
      .opened,
    1,
  );
});
test("Owner access stays scoped to the jar, supports recovery, sign out, and removal", async (t) => {
  const post = fixture(t);
  const owner = await post({ action: "create", name: "Ari" });
  const other = await post({ action: "create", name: "Jo" });
  const { id } = (await post({ action: "inbox" }, owner.cookie)).jar;
  await post({ ...note, id });
  await post(
    { action: "remove", id, note: note.note },
    other.cookie,
    midnight,
    403,
  );
  await post({ action: "pause", paused: true, id }, owner.cookie);
  await post({ ...note, id }, "", midnight, 404);
  const { code } = await post({ action: "newCode", id }, owner.cookie);
  await post({ action: "recover", code: owner.code }, "", midnight, 403);
  const session = await post({ action: "recover", code });
  await post({ action: "logout" }, owner.cookie);
  assert.equal((await post({ action: "inbox" }, owner.cookie)).jar, null);
  assert.equal((await post({ action: "inbox" }, session.cookie)).jar.count, 1);
  await post({ action: "deleteJar", id }, session.cookie);
  assert.equal((await post({ action: "inbox" }, session.cookie)).jar, null);
  await post({ action: "recover", code }, "", midnight, 403);
  await post({ action: "invite", id }, "", midnight, 404);
  assert.equal((await post({ action: "inbox" }, other.cookie)).jar.name, "Jo");
});
test("Reject empty notes, oversized notes, invalid zones and rapid sends", async (t) => {
  const post = fixture(t);
  await post(
    { action: "create", name: "Ari", zone: "bad-zone" },
    "",
    midnight,
    400,
  );
  const { cookie } = await post({ action: "create", name: "Ari" });
  const { id } = (await post({ action: "inbox" }, cookie)).jar;
  await post({ ...note, id, body: "  " }, "", midnight, 400);
  await post({ ...note, id, body: "z".repeat(321) }, "", midnight, 400);
  for (let i = 0; i < 13; i++) await post({ ...note, id }, "", midnight);
  await post({ ...note, id }, "", midnight, 429);
  await post({ ...note, id }, "", midnight + 61000);
});

test("Invitation recognizes its own session and self wishes respect jar ownership and the midnight seal", async (t) => {
  const post = fixture(t);
  const owner = await post({
    action: "create",
    name: "Ari",
    zone: "Asia/Kolkata",
  });
  const other = await post({ action: "create", name: "Sam" });
  const { id } = (await post({ action: "inbox" }, owner.cookie)).jar;
  const invite = { action: "invite", id };
  assert.equal((await post(invite, owner.cookie)).ownJar, true);
  assert.equal(
    (await post(invite, owner.cookie, midnight + 61 * 86400000)).ownJar,
    undefined,
  );
  const friend = await post(invite, other.cookie);
  assert.equal(friend.name, "Ari");
  assert.equal(friend.hasJar, true);
  assert.equal(friend.ownJar, undefined);
  assert.equal(friend.jar, undefined);
  const self = { ...note, action: "self", id };
  await post(self, "", midnight - 1, 403);
  await post(self, other.cookie, midnight - 1, 403);
  await post({ action: "pause", id, paused: true }, owner.cookie);
  await post(invite, "", midnight - 1, 404);
  assert.equal((await post(invite, owner.cookie)).ownJar, true);
  await post(self, owner.cookie);
  await post(self, owner.cookie);
  const sealed = (await post({ action: "inbox" }, owner.cookie)).jar;
  assert.equal(sealed.count, 1);
  assert.deepEqual(sealed.notes, []);
  const opened = (await post({ action: "inbox" }, owner.cookie, midnight)).jar;
  assert.equal(opened.notes[0].body, note.body);
  assert.equal(opened.notes[0].sender, "Ari");
});
