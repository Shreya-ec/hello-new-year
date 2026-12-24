// Sample motion in CSS pixels and milliseconds, independently of display refresh.
export type PullPoint = { x: number; y: number; time: number };

export function samplePull(points: PullPoint[], point: PullPoint) {
  const last = points.at(-1);
  if (last && point.time < last.time) return;
  if (last && point.y < last.y - 4) points.length = 0;
  points.push(point);
  while (points.length > 1 && point.time - points[0].time > 100) points.shift();
}

// Only a deliberate downward throw should override a parked fold. A pause,
// reversal or sideways sweep should leave the tip where the user released it.
export function pullVelocity(points: PullPoint[], height: number) {
  if (points.length < 2) return 0;
  const first = points[0],
    last = points[points.length - 1];
  const distance = last.y - first.y;
  const travel = Math.max(36, Math.min(56, height * 0.06));
  if (distance < travel || distance < Math.abs(last.x - first.x) * 0.7)
    return 0;
  const speed = distance / Math.max(16, last.time - first.time);
  return speed >= Math.max(0.85, Math.min(1.2, height / 850))
    ? Math.min(3.5, speed)
    : 0;
}
