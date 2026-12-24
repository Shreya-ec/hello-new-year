import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openInbox } from "../scripts/feedback.mjs";

test("Only explicit feedback is saved, retries count once and notes survive restart", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "hello-notes-"));
  let inbox = openInbox(dir);
  t.after(() => {
    inbox.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const visitor = "a".repeat(32);
  const note = {
    kind: "note",
    visitor,
    id: "b".repeat(32),
    text: " Happy New Year! ",
  };
  for (const input of [
    null,
    {},
    { kind: "wish" },
    { ...note, visitor: "bad" },
    { ...note, text: " " },
    { ...note, text: "x".repeat(401) },
  ])
    assert.equal(inbox.add(input), false);
  for (let i = 0; i < 2; i++) {
    assert(inbox.add({ kind: "turn" }));
    assert(inbox.add({ kind: "heart", visitor }));
    assert(inbox.add(note));
  }
  assert(inbox.add({ kind: "heart", visitor: "c".repeat(32) }));
  inbox.close();
  inbox = openInbox(dir);
  const { messages, ...counts } = inbox.read();
  assert.deepEqual(counts, { turns: 2, respondents: 2, hearts: 2, notes: 1 });
  assert.deepEqual(
    messages.map((m) => m.note),
    ["Happy New Year!"],
  );
  assert.equal(messages[0].visitor, undefined);
});
