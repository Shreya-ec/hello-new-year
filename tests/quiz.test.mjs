import { test } from "node:test";
import assert from "node:assert/strict";
import { winner } from "../lib/quiz.ts";
test("each era is reachable and most recent answer breaks tied scores", () => {
  for (let i = 0; i < 6; i++) assert.equal(winner([i, i, i, 4, 3]), i);
  assert.equal(winner([1, 1, 3, 3, 2]), 3);
});
