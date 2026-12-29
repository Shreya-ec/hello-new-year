"use client";
import { useEffect, useRef } from "react";
import type { Story } from "@/lib/traditionArt";
import land from "./land.json";

// Approximate map markers for the countries in this collection, in degrees.
const markers: Record<Story["country"], [number, number]> = {
  Spain: [-3.7, 40.4],
  Colombia: [-74, 4.7],
  Brazil: [-43.2, -22.9],
  Japan: [139.7, 35.7],
  Greece: [23.7, 38],
  Denmark: [12.6, 55.7],
  Scotland: [-3.2, 56],
  Italy: [12.5, 41.9],
  Philippines: [121, 14.6],
  Netherlands: [4.9, 52.4],
};

const rad = Math.PI / 180;
function point(lon: number, lat: number) {
  return [
    Math.cos(lat * rad) * Math.sin(lon * rad),
    Math.sin(lat * rad),
    Math.cos(lat * rad) * Math.cos(lon * rad),
  ];
}
// Natural Earth 1:110m land polygons, sampled at 1.25° latitude intervals.
// https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/
// Each row gives latitude, samples per parallel and [start, end) runs of land.
const dots = land.flatMap(([lat, n, ...runs]) => {
  const row: number[][] = [];
  for (let i = 0; i < runs.length; i += 2)
    for (let j = runs[i]; j < runs[i + 1]; j++)
      row.push(point((j * 360) / n - 180, lat));
  return row;
});
const grid = [
  ...Array.from({ length: 12 }, (_, i) =>
    Array.from({ length: 91 }, (_, j) => point(i * 30, j * 2 - 90)),
  ),
  ...Array.from({ length: 5 }, (_, i) =>
    Array.from({ length: 181 }, (_, j) => point(j * 2, i * 30 - 60)),
  ),
];

function draw(
  ctx: CanvasRenderingContext2D,
  lon: number,
  lat: number,
  marker: number[],
) {
  const a = Math.sin(lon * rad),
    b = Math.cos(lon * rad),
    c = Math.sin(lat * rad),
    d = Math.cos(lat * rad);
  function project([x, y, z]: number[]) {
    const depth = x * a + z * b;
    return [
      360 + 316 * (x * b - z * a),
      360 - 316 * (y * d - depth * c),
      y * c + depth * d,
    ];
  }
  ctx.clearRect(0, 0, 720, 720);
  function circle(x: number, y: number, r: number, fill?: string) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    } else ctx.stroke();
  }
  ctx.strokeStyle = "#efd49d99";
  ctx.lineWidth = 1.5;
  circle(360, 360, 340);
  ctx.setLineDash([1.8, 6]);
  ctx.lineWidth = 7;
  circle(360, 360, 330);
  ctx.setLineDash([]);
  ctx.lineWidth = 1.5;
  const sea = ctx.createRadialGradient(246, 175, 0, 360, 360, 318);
  sea.addColorStop(0, "#504577");
  sea.addColorStop(0.78, "#271f4a");
  sea.addColorStop(1, "#463868");
  ctx.beginPath();
  ctx.arc(360, 360, 316, 0, 2 * Math.PI);
  ctx.fillStyle = sea;
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#e1d3ef36";
  for (const line of grid) {
    ctx.beginPath();
    let visible = false;
    for (const p of line) {
      const [x, y, z] = project(p);
      if (z > 0) {
        if (visible) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      visible = z > 0;
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#f5d196";
  ctx.beginPath();
  for (const p of dots) {
    const [x, y, z] = project(p);
    if (z <= 0) continue;
    const radius = (ctx.canvas.width < 330 ? 1.9 : 1) + 1.42 * z;
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
  }
  ctx.fill();
  const [x, y, z] = project(marker);
  if (z > 0) {
    ctx.strokeStyle = "#fff9e9";
    ctx.lineWidth = 3;
    circle(x, y, 22, "#201332b8");
    ctx.stroke();
    circle(x, y, 11, "#ffcf77");
  }
}

export default function TraditionGlobe({
  country,
  preview,
}: {
  country: Story["country"];
  preview: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<number[] | null>(null);
  useEffect(() => {
    const surface = canvas.current!;
    const ctx = surface.getContext("2d");
    if (!ctx) return;
    // Render at the displayed pixel density so the small globe doesn't alias.
    const fit = () => {
      const size = Math.max(
        1,
        Math.round(surface.clientWidth * Math.min(3, devicePixelRatio)),
      );
      if (surface.width === size) return;
      surface.width = surface.height = size;
      ctx.setTransform(size / 720, 0, 0, size / 720, 0, 0);
      if (view.current) draw(ctx, view.current[0], view.current[1], marker);
    };
    const [lon, lat] = markers[country];
    const marker = point(lon, lat);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(surface);
    const goal = [lon + 8, lat * 0.67];
    const firstView = !view.current;
    const [x, y] = view.current ?? goal;
    const dx = ((goal[0] - x + 540) % 360) - 180;
    const start = performance.now();
    let frame: number;
    function render(t: number) {
      const eased = 1 - (1 - t) ** 3;
      view.current = [x + dx * eased, y + (goal[1] - y) * eased];
      draw(ctx!, view.current[0], view.current[1], marker);
      if (t < 1)
        frame = requestAnimationFrame((now) =>
          render(Math.min(1, Math.max(0, now - start) / 560)),
        );
      else view.current = goal;
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    render(firstView || motion.matches ? 1 : 0);

    // The globe preloads offscreen. Wait until it can actually be seen
    // before giving the longitudes one gentle sweep and returning to centre.
    let entry: IntersectionObserver | undefined;
    if (firstView && preview && !motion.matches) {
      entry = new IntersectionObserver(
        ([visible]) => {
          if (visible.intersectionRatio < 0.8) return;
          entry?.disconnect();
          // A single composited turn on touch screens avoids projecting
          // thousands of points on every frame of a native swipe.
          if (matchMedia("(pointer: coarse)").matches) {
            surface.setAttribute("data-hint", "");
            return;
          }
          const start = performance.now();
          function hint(now: number) {
            const t = motion.matches ? 1 : Math.min(1, (now - start) / 1050);
            const shift = 16 * Math.sin(Math.PI * t) ** 2;
            draw(ctx!, goal[0] + shift, goal[1], marker);
            if (t < 1) frame = requestAnimationFrame(hint);
          }
          frame = requestAnimationFrame(hint);
        },
        { threshold: 0.8 },
      );
      entry.observe(surface);
    }
    return () => {
      entry?.disconnect();
      surface.removeAttribute("data-hint");
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [country, preview]);
  return <canvas ref={canvas} width={720} height={720} aria-hidden />;
}
