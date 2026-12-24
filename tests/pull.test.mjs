import { test } from "node:test";
import assert from "node:assert/strict";
import { pullVelocity, samplePull } from "../lib/pull.ts";

function speed(samples, height = 844) {
  const points = [];
  for (const [time, y, x = 260] of samples) samplePull(points, { x, y, time });
  return pullVelocity(points, height);
}

test("a fast diagonal pull carries momentum, a slow pull over the same distance parks", () => {
  assert(
    speed([
      [0, 90],
      [30, 150, 235],
      [65, 210, 200],
    ]) > 0,
  );
  assert.equal(
    speed([
      [0, 90],
      [150, 150, 235],
      [300, 210, 200],
    ]),
    0,
  );
});

test("a pause, reversal, sideways drag or small jitter cancels a throw", () => {
  assert.equal(
    speed([
      [0, 90],
      [45, 200],
      [180, 200],
    ]),
    0,
  );
  assert.equal(
    speed([
      [0, 90],
      [45, 200],
      [65, 175],
    ]),
    0,
  );
  assert.equal(
    speed([
      [0, 90],
      [44, 150, 100],
    ]),
    0,
  );
  assert.equal(
    speed([
      [0, 90],
      [10, 112],
    ]),
    0,
  );
});

test("the last acceleration counts even after a slow start, at 60 and 120 Hz", () => {
  for (const hz of [60, 120]) {
    const samples = [[0, 90]];
    for (let n = 0; n <= hz / 12; n++)
      samples.push([500 + (n * 1000) / hz, 180 + (n * 1800) / hz]);
    assert(Math.abs(speed(samples) - 1.8) < 0.001);
  }
});
