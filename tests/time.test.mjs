import { test } from "node:test";
import assert from "node:assert/strict";
import { target, remaining } from "../lib/time.ts";
for (const [zone, time] of Object.entries({
  "Asia/Kolkata": "2026-12-31T18:30",
  "America/New_York": "2027-01-01T05:00",
  "Australia/Sydney": "2026-12-31T13:00",
  "Pacific/Chatham": "2026-12-31T10:15",
  "Pacific/Kiritimati": "2026-12-31T10:00",
}))
  test(zone, () => assert.equal(target(zone), Date.parse(time + "Z")));
test("local midnight and final second", () => {
  assert.equal(target(), +new Date(2027, 0, 1));
  assert.deepEqual(remaining(target(), target() - 1000), [
    "00",
    "00",
    "00",
    "01",
  ]);
  assert.deepEqual(remaining(target(), target() - 1), ["00", "00", "00", "01"]);
  assert.deepEqual(remaining(target(), target()), ["00", "00", "00", "00"]);
  assert.deepEqual(remaining(target(), target() + 1), ["00", "00", "00", "00"]);
});
