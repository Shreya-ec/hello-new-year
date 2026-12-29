"use client";
import { useState, useRef, useEffect, useMemo, type RefObject } from "react";
import { enterOnce } from "@/components/useInView";
import { z } from "zod/mini";
import { muse } from "@/components/Choices";
import { photo, cover, serif, lines } from "@/lib/export";
import { notice } from "@/lib/storage";
export const sizes = [
  [2560, 1440],
  [1440, 3120],
  [1080, 1920],
  [1800, 1800],
];
export { templates, styles } from "./boardTemplates";
const captions = [
  "Slow mornings",
  "In full bloom",
  "Work with purpose",
  "Take the scenic route",
  "More time together",
  "A little of everything",
  "Off the beaten path",
  "A little every day",
  "My next chapter",
  "New places",
];
export const affirm = [
  "I can take my time.",
  "I am growing at my pace.",
  "My work has value.",
  "I welcome the unfamiliar.",
  "I make room for love.",
  "I get to begin again.",
  "I can find my way.",
  "Small steps count.",
  "My ideas deserve a hearing.",
  "I make time to explore.",
];
const colors = [
  "#efe3d5",
  "#f5dfe8",
  "#d9e1d6",
  "#dbeaf3",
  "#f4d9cf",
  "#e7def4",
  "#d8e3dc",
  "#e2e8cd",
  "#e7dccc",
  "#d4e7ee",
];
const sets = [
  [118, 124, 129],
  [179, 175, 172],
  [169, 167, 180],
  [173, 170, 176],
  [171, 174, 168],
  [122, 145, 123],
  [121, 126, 160],
  [141, 125, 161],
  [120, 142, 162],
  [139, 132, 163],
];
const unit = z.number().check(z.minimum(0), z.maximum(1));
const item = z
  .object({
    type: z.enum(["image", "text", "sticker"]),
    value: z.string(),
    x: unit,
    y: unit,
    w: unit,
    h: unit,
    angle: z.number(),
    tilt: z.optional(z.number()),
    color: z.string(),
  })
  .check(
    z.refine(
      (it) =>
        it.type !== "image" ||
        /^\/muse(?:[0-9]|[1-9]\d|1[0-7]\d|18[01])\.webp$/.test(it.value) ||
        it.value.startsWith("data:image/jpeg;base64,"),
    ),
  );
export const schema = z.object({
  template: z.int().check(z.minimum(0), z.maximum(9)),
  format: z.int().check(z.minimum(0), z.maximum(3)),
  layout: z.int().check(z.minimum(0), z.maximum(2)),
  bg: z.string(),
  items: z.array(item),
});
export type Item = z.infer<typeof item>;
export function preset(template = 0, format = 3, layout = 0) {
  const items: Item[] = [];
  const add = (
    type: Item["type"],
    value: string,
    x: number,
    y: number,
    w: number,
    h: number,
    angle: number,
  ) =>
    items.push({
      type,
      value,
      x,
      y,
      w,
      h,
      angle: layout === 0 ? angle : 0,
      color: "#34263e",
    });
  const path = (n: number) => muse(sets[template][n]);
  if (layout !== 2) {
    add("image", path(0), 0.06, 0.07, 0.46, 0.54, -4);
    add("image", path(1), 0.58, 0.08, 0.35, 0.32, 5);
    add("image", path(2), 0.49, 0.49, 0.44, 0.43, 3);
    add("text", "2027", 0.07, 0.66, 0.34, 0.11, 0);
    add("text", captions[template], 0.05, 0.78, 0.4, 0.1, 0);
    add("sticker", "✦", 0.45, 0.38, 0.14, 0.15, 0);
  }
  return { template, format, layout, bg: colors[template], items };
}

export type BoardData = z.infer<typeof schema>;
function paintBoard(
  c: CanvasRenderingContext2D,
  { bg, items, format }: BoardData,
  photos: Map<string, HTMLImageElement | null>,
) {
  const [W, H] = sizes[format];
  c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0);
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  for (const it of items) {
    const w = it.w * W,
      h = it.h * H;
    c.save();
    c.translate(it.x * W + w / 2, it.y * H + h / 2);
    c.rotate((it.angle * Math.PI) / 180);
    if (it.type === "image") {
      const pad = Math.min(w, h) * 0.04;
      c.shadowColor = "#38203430";
      c.shadowBlur = 28;
      c.shadowOffsetY = 14;
      c.fillStyle = "#fffdf6";
      c.fillRect(-w / 2, -h / 2, w, h);
      c.shadowColor = "transparent";
      const decoded = photos.get(it.value);
      if (decoded)
        cover(c, decoded, -w / 2 + pad, -h / 2 + pad, w - 2 * pad, h - 2 * pad);
      else {
        c.fillStyle = "#5e3b55";
        c.font = "500 " + Math.floor(Math.min(w / 10, h / 3)) + "px " + serif;
        c.textAlign = "center";
        c.fillText("Missing photo", 0, 0, w * 0.9);
      }
    } else {
      c.fillStyle = it.color;
      c.textAlign = "center";
      c.textBaseline = "middle";
      let size = Math.floor(Math.min(h * 0.85, w * 1.2)),
        rows = [it.value];
      do {
        c.font = "600 " + size + "px " + serif;
        rows = lines(c, it.value, w);
        if (rows.length * size <= h || size < 10) break;
        size = Math.floor(size * 0.92);
      } while (size > 0);
      rows.forEach((r, j) =>
        c.fillText(r, 0, (j - (rows.length - 1) / 2) * size, w),
      );
    }
    c.restore();
  }
}
type Cache = Map<string, Promise<HTMLImageElement | null>>;
export function useArtwork(
  ref: RefObject<HTMLCanvasElement | null>,
  board: BoardData,
  enabled = true,
) {
  const cache = useRef<Cache>(new Map());
  const [rendered, set] = useState<BoardData | null>(null);
  const [missing, warn] = useState(false);
  useEffect(() => {
    if (!enabled) {
      cache.current.clear();
      set(null);
      return;
    }
    let cancelled = false,
      frame = 0;
    const assets = cache.current;
    const used = new Set(
      board.items.filter((it) => it.type === "image").map((it) => it.value),
    );
    for (const key of assets.keys()) if (!used.has(key)) assets.delete(key);
    async function render() {
      const photos = new Map<string, HTMLImageElement | null>();
      await Promise.all(
        [...used].map(async (src) => {
          if (!assets.has(src))
            assets.set(
              src,
              photo(src).catch(() => null),
            );
          photos.set(src, (await assets.get(src)) ?? null);
        }),
      );
      await document.fonts.load("600 64px " + serif);
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        if (!ref.current || cancelled) return;
        try {
          paintBoard(ref.current.getContext("2d")!, board, photos);
          warn([...photos.values()].includes(null));
          set(board);
        } catch {
          notice("Couldn’t draw this board. Try a smaller canvas.");
        }
      });
    }
    render().catch(() => {
      if (!cancelled) notice("Unable to draw this design. Please retry.");
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [board, ref, enabled]);
  return { painted: rendered === board, missing };
}
export function Sample({
  template,
  size = 420,
  layered = false,
}: {
  template: number;
  size?: number;
  layered?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const board = useMemo(() => preset(template), [template]);
  // Use the editor's exact preset for the preview. Only the lettering
  // needs a canvas here. Each real photo can move without repainting it.
  const paper = useMemo(
    () =>
      layered
        ? { ...board, items: board.items.filter((it) => it.type === "text") }
        : board,
    [board, layered],
  );
  useArtwork(ref, paper);
  const surface = <canvas aria-hidden width={size} height={size} ref={ref} />;
  if (!layered) return surface;
  return (
    <div ref={enterOnce} aria-hidden>
      {surface}
      {board.items.map((it, i) => {
        if (it.type === "text") return null;
        const style = {
          left: it.x * 100 + "%",
          top: it.y * 100 + "%",
          width: it.w * 100 + "%",
          height: it.h * 100 + "%",
          rotate: it.angle + "deg",
        };
        return it.type === "image" ? (
          <img
            key={it.value}
            alt=""
            draggable={false}
            decoding="async"
            src={it.value}
            style={{ ...style, padding: Math.min(it.w, it.h) * 4 + "%" }}
          />
        ) : (
          <b key={i} style={style}>
            {it.value}
          </b>
        );
      })}
    </div>
  );
}
