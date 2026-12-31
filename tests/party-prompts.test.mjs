import { test } from "node:test";
import assert from "node:assert/strict";
import { dealDilemmas, dilemmas } from "../features/partyPrompts.ts";

test("every preview starts a six-round game and replay gives six fresh dilemmas", () => {
  const unique = new Set(dilemmas.map((pair) => [...pair].sort().join("|")));
  assert.equal(unique.size, dilemmas.length);
  for (const [index, pair] of dilemmas.entries()) {
    assert.equal(new Set(pair).size, 2);
    const game = dealDilemmas(index);
    assert.equal(game[0], pair);
    const replay = dealDilemmas(undefined, game);
    for (const rounds of [game, replay]) {
      assert.equal(rounds.length, 6);
      assert(rounds.every((question) => dilemmas.includes(question)));
    }
    assert.equal(new Set([...game, ...replay]).size, 12);
  }
});
