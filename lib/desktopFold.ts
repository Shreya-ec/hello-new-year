// The wide cover is already peeled from top to bottom at rest.
// All coordinates are fractions of the sheet, as in the mobile fold.
export function desktopFold(progress: number, tilt: number) {
  const p = Math.max(0, progress);
  const closed = Math.max(0, -progress);
  const sweep = Math.max(0, (p - 0.48) / 0.52) ** 2;
  const shift = 0.71 * p + 0.84 * sweep;
  const scale = 1 - 0.92 * closed;
  const position = (v: number) => 1 - (1 - v) * scale - shift;
  const ax = position(0.452),
    ay = 0.145 * scale;
  const bx = position(0.656 + 0.26 * closed) + 0.15 * p,
    by = 0.954 * scale + 0.33 * p;
  const slope = (bx - ax) / (by - ay);
  const along = (v: number) => ax + (v - ay) * slope;
  const x = position(0.389),
    y = 0.745 * scale + 0.23 * p + tilt * (1 - sweep) * scale;
  const top = position(0.365),
    end = (1.42 - 0.29 * closed) * scale + 0.35 * p;
  const start = `M ${ax} ${ay}`;
  const shoulder = ay + (y - ay) * 0.28;
  const heel = by - (by - y) * 0.41;
  const r = 0.003 * scale;
  const arc = `C ${along(shoulder)} ${shoulder} ${x + 0.046 * scale} ${y - (y - ay) * 0.48} ${x} ${y - r}
 Q ${x - r * 0.3} ${y} ${x + r} ${y + r}
 C ${x + (bx - x) * 0.55} ${y + (by - y) * 0.42} ${along(heel)} ${heel} ${bx} ${by}`;
  const curve = `M ${top} 0 C ${position(0.419)} ${ay * 0.29} ${along(ay * 0.61)} ${ay * 0.61} ${ax} ${ay}
 ${arc} C ${along(by + 0.085 * scale)} ${by + 0.085 * scale} ${1 - 0.06 * scale} ${end - 0.05 * scale} 1 ${end}`;
  const normal = (along(y) - x) / (1 + slope * slope);
  return {
    top,
    x,
    y,
    end,
    along,
    curve,
    face: curve + " V 3 H -3 V 0 Z",
    flap: start + arc + " Z",
    seam: start + ` L ${bx} ${by}`,
    roll: {
      ax,
      ay,
      bx,
      by,
      slope,
      gx: x + normal,
      gy: y - normal * slope,
      darkWidth: 0.105 * scale,
      left: `matrix(${(ax - x) * 0.62} ${(ay - y) * 0.62} ${0.075 * scale} ${0.012 * scale} ${x + 0.053 * scale} ${(y + ay) / 2})`,
      bottom: `matrix(${(bx - x) * 0.65} ${(by - y) * 0.65} ${-0.022 * scale} ${0.071 * scale} ${(x + bx) / 2} ${(y + by) / 2})`,
      tip: `matrix(${0.075 * scale} 0 0 ${0.11 * scale} ${x} ${y})`,
    },
  };
}
