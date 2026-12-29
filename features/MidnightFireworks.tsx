"use client";
import { useEffect, useRef } from "react";
import s from "./midnight.module.css";

// Seconds, position in the sky, radius relative to the shorter side, colour.
const shells = [
  [0, 0.18, 0.19, 0.32, "#ffda88"],
  [0.55, 0.86, 0.31, 0.3, "#ffbdca"],
  [1.5, 0.08, 0.63, 0.21, "#e5ceff"],
  [2.6, 0.74, 0.13, 0.26, "#ffe1a1"],
  [3.2, 0.16, 0.35, 0.29, "#ffbcb3"],
  [4.3, 0.93, 0.57, 0.24, "#ffda88"],
  [5.2, 0.32, 0.1, 0.21, "#dcc4ff"],
  [6.3, 0.79, 0.25, 0.34, "#ffe1a1"],
  [7.4, 0.07, 0.48, 0.23, "#ffc7d9"],
  [8.4, 0.86, 0.55, 0.21, "#e1ccff"],
  [9.1, 0.12, 0.2, 0.32, "#ffda88"],
  [9.65, 0.85, 0.17, 0.31, "#ffe4ab"],
] as const;

export function MidnightFireworks() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const brush = ctx;
    let width = 0,
      height = 0,
      frame = 0,
      start = 0;
    const resize = new ResizeObserver(() => {
      width = el.clientWidth;
      height = el.clientHeight;
      const ratio = Math.min(
        devicePixelRatio,
        2,
        1800 / Math.max(1, width, height),
      );
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      brush.setTransform(ratio, 0, 0, ratio, 0, 0);
      brush.lineCap = "round";
    });
    resize.observe(el);

    function draw(now: number) {
      start ||= now;
      const time = (now - start) / 1000;
      brush.clearRect(0, 0, width, height);
      if (time >= 12) {
        view.disconnect();
        resize.disconnect();
        el.width = el.height = 0;
        return;
      }
      const unit = Math.min(width, height, 950);
      for (const [delay, x, y, size, colour] of shells) {
        const age = time - delay;
        if (age < -0.48 || age >= 2.35) continue;
        const cx = x * width,
          cy = y * height,
          radius = size * unit;
        brush.strokeStyle = colour;
        brush.fillStyle = colour;
        if (age < 0) {
          const lift = (-age / 0.48) ** 1.7;
          brush.globalAlpha = 0.75 * (1 - lift);
          brush.lineWidth = 1.2;
          brush.beginPath();
          brush.moveTo(cx, cy + lift * radius);
          brush.lineTo(cx, cy + 1 + lift * radius * 1.25);
          brush.stroke();
          continue;
        }
        // Drag slows the expanding shell while gravity bends the trails down.
        const tail = Math.max(0, age - Math.min(0.36, age * 0.58));
        const reach = (t: number) => radius * (1 - Math.exp(-2.7 * t));
        const headR = reach(age),
          tailR = reach(tail);
        const headY = cy + radius * 0.105 * age * age;
        const tailY = cy + radius * 0.105 * tail * tail;
        for (let i = 0; i < 64; i++) {
          const angle = i * 2.4 + delay;
          const speed = 0.43 + ((i * 37) % 61) / 100;
          const dx = Math.cos(angle) * speed,
            dy = Math.sin(angle) * speed;
          const fade = Math.min(1, (2.35 - age - (i % 6) * 0.14) * 0.72);
          if (fade <= 0) continue;
          const px = cx + dx * headR,
            py = headY + dy * headR;
          brush.globalAlpha = fade * 0.76;
          brush.lineWidth = i % 3 === 0 ? 1.5 : 1;
          brush.beginPath();
          brush.moveTo(cx + dx * tailR, tailY + dy * tailR);
          brush.lineTo(px, py);
          brush.stroke();
          if (i % 4 === 0) {
            // A few embers linger behind the main streak.
            for (let j = 1; j <= 4; j++) {
              const t = tail - j * 0.04;
              if (t <= 0) break;
              brush.globalAlpha = fade * (1 - j * 0.18);
              const r = reach(t);
              brush.fillRect(
                cx + dx * r,
                cy + dy * r + radius * 0.105 * t * t,
                1.35,
                1.35,
              );
            }
          }
          brush.globalAlpha = fade * (0.82 + 0.18 * Math.cos(7 * age + i));
          brush.beginPath();
          brush.arc(px, py, i % 4 ? 1.1 : 1.8, 0, Math.PI * 2);
          brush.fill();
        }
      }
      frame = requestAnimationFrame(draw);
    }
    // The homepage finale can be far below the fold when midnight arrives.
    const view = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    });
    view.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
    };
  }, []);
  return (
    <canvas ref={canvas} aria-hidden className={s.finale + " celebrate"} />
  );
}
