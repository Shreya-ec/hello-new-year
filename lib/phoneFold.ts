export type Grip = { x: number; y: number; weight: number };

// Only the release animation blends back into the automatic turn.
// Under a finger, weight is exactly one and the tip is unconstrained.
function guided(grip: Grip | null, normal: number, held: number) {
  if (!grip || !grip.weight) return normal;
  if (grip.weight === 1) return held;
  return normal + (held - normal) * grip.weight;
}

// Coordinates are fractions of the paper. A and B are tangent points on the
// roll. Build the curve and its light in the same SVG coordinate system.
export function phoneFold(
  progress: number,
  tilt: number,
  aspect: number,
  grip: Grip | null = null,
  hint = 0,
) {
  const p = Math.max(0, progress),
    closed = Math.max(0, -progress);
  const lift = Math.min(1, p / 0.6);
  const sweep = Math.max(0, (p - 0.54) / 0.46) ** 2;
  // Keep the resting dog-ear square in physical pixels on any paper size.
  const unit = Math.min(1, 1 / aspect);
  const size = unit * (0.235 + 0.026 * hint) * (1 - 0.84 * closed);
  const bend = tilt * (1 - sweep);
  const x = guided(
    grip,
    1 - size - 1.16 * p - 0.9 * sweep + bend * 0.4,
    grip?.x ?? 1,
  );
  const y = guided(
    grip,
    (size + unit * 0.012 * hint) * aspect +
      0.93 * p +
      0.64 * sweep +
      bend * 0.4,
    grip?.y ?? 0,
  );
  // Both tangent points move with the free tip. After release the
  // lower end of the crease must also clear the left edge of the page.
  const width = Math.max(0.012, 1 - x);
  const height = Math.max(0.012, y);
  const ax = 1 - 1.13 * width,
    ay = 0.065 * height;
  const bx = 1 - 0.066 * width - 1.02 * sweep * (1 - (grip?.weight ?? 0)),
    by = 1.115 * height;
  const slope = (bx - ax) / (by - ay);
  const along = (v: number) => ax + (v - ay) * slope;
  const top = ax - 0.105 * width;
  const end = by + 0.1 * height;
  const dx = Math.max(1e-5, along(y) - x);
  const radius = Math.min(0.007 * unit, width * 0.024, height * 0.024);
  // Center the rounded tip on the contact point (the midpoint of the
  // quadratic), rather than placing the contact at its control handle.
  const tipX = x - radius * 0.3375 * (grip?.weight ?? 0);
  const tipY = y + radius * 0.1075 * (grip?.weight ?? 0);
  // A pair of curved edges joined by the small radius of the lifted tip.
  const shoulder = ay + height * 0.27;
  const finish = by - height * 0.24;
  const arc = `C ${along(shoulder)} ${shoulder} ${x + width * 0.07} ${y - height * 0.42} ${tipX + radius * 0.35} ${tipY - radius * 0.55}
 Q ${tipX} ${tipY} ${tipX + radius} ${tipY + radius * 0.12}
 C ${x + (bx - x) * 0.46} ${y + height * 0.055} ${along(finish)} ${finish} ${bx} ${by}`;
  const start = `M ${ax} ${ay}`;
  const curve = `M ${top} 0 C ${ax - width * 0.064} 0 ${along(ay * 0.46)} ${ay * 0.46} ${ax} ${ay}
 ${arc} C ${along(by + height * 0.04)} ${by + height * 0.04} 1 ${by + height * 0.06} 1 ${end}`;
  const normal = dx / (1 + slope ** 2);
  const spread = Math.min(0.115 * unit, 0.42 * dx, (0.52 * height) / aspect);
  // Two soft shadows follow the lifted edges. The transformed gradients
  // stay inexpensive on high-DPI displays and taper into the contact points.
  function shadow(
    vx: number,
    vy: number,
    thickness: number,
    ox: number,
    oy: number,
  ) {
    const size = Math.max(1e-6, Math.hypot(vx * aspect, vy));
    return `matrix(${vx * 0.74} ${vy * 0.74} ${(-vy * thickness) / size} ${(vx * aspect ** 2 * thickness) / size} ${x + vx * 0.43 + ox} ${y + vy * 0.43 + oy})`;
  }
  return {
    top,
    x,
    y,
    end,
    along,
    curve,
    face: curve + " V 3 H -3 V 0 Z",
    flap: start + arc + " Z",
    seam: start + " L " + bx + " " + by,
    roll: {
      gx: x + normal,
      gy: y - normal * slope,
      ax,
      ay,
      bx,
      by,
      tip: `matrix(${spread} 0 0 ${spread * aspect} ${x} ${y})`,
      left: shadow(
        ax - x,
        ay - y,
        spread * (0.84 + lift * 0.35),
        0.133 * width,
        0.09 * spread * aspect,
      ),
      bottom: shadow(bx - x, by - y, spread, -0.06 * spread, -0.12 * height),
      darkWidth: 0.105 / (1 + slope * slope),
      slope,
    },
  };
}
