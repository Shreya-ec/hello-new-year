"use client";
import { insight } from "@/lib/insights";
import { useState, useRef, useEffect, type PointerEvent } from "react";
import {
  Check,
  Shuffle,
  Undo2,
  Eye,
  Download,
  Trash2,
  Redo2,
  ImagePlus,
} from "lucide-react";
import { muse } from "@/components/Choices";
import { Sheet, Field, Tabs } from "@/components/UI";
import { notice } from "@/lib/storage";
import { readPhoto, output } from "@/lib/export";
import {
  colors,
  templates,
  affirm,
  sizes,
  useArtwork,
  type Item,
  type BoardData,
} from "./boardArtwork";
import css from "./create.module.css";
export default function BoardEditor({
  current,
  save,
  reset,
  close,
  canUndo,
  canRedo,
  restore,
  store,
  status,
}: {
  current: BoardData;
  save: (next: BoardData) => void;
  reset: (template: number, layout: number) => boolean | undefined;
  close: () => void;
  canUndo: boolean;
  canRedo: boolean;
  restore: (back: boolean) => void;
  store: (next: BoardData) => Promise<void>;
  status: string;
}) {
  const [moving, stage] = useState<BoardData | null>(null);
  const board = moving ?? current;
  const [active, select] = useState(-1),
    [tool, switchTool] = useState(0),
    [preview, show] = useState(false),
    [busy, loading] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    index: number;
    pointer: number;
  } | null>(null);
  const { painted, missing } = useArtwork(canvas, board);
  const uploadId = useRef(0);
  useEffect(
    () => () => {
      uploadId.current++;
    },
    [],
  );
  async function upload(file: File, replace = false) {
    const ticket = ++uploadId.current;
    loading(true);
    try {
      const src = await readPhoto(file);
      if (ticket !== uploadId.current) return;
      if (replace) change(active, { value: src });
      else add("image", src);
    } catch {
      insight("uploadFail");
      notice("Choose a readable image under 25 MB.");
    } finally {
      loading(false);
    }
  }
  const { format, items, template, layout, bg } = board,
    [W, H] = sizes[format],
    selected = items[active];
  function pick(i: number) {
    select(i);
    if (i >= 0) switchTool(1);
  }
  function change(i: number, patch: Partial<Item>) {
    save({
      ...board,
      items: items.map((it, k) => (k === i ? { ...it, ...patch } : it)),
    });
  }
  function add(type: Item["type"], value: string) {
    const w = type === "sticker" ? 0.16 : 0.38,
      h = type === "image" ? 0.34 : 0.14;
    save({
      ...board,
      items: [
        ...items,
        {
          type,
          value,
          x: 0.5 - w / 2,
          y: 0.5 - h / 2,
          w,
          h,
          angle: 0,
          color: "#34263e",
        },
      ],
    });
    pick(items.length);
  }
  function replace(template: number, layout: number) {
    if (reset(template, layout)) pick(-1);
  }
  function history(back: boolean) {
    restore(back);
    select(-1);
  }
  function removePiece() {
    save({ ...board, items: items.filter((_, i) => i !== active) });
    pick(-1);
  }
  function quickEdit() {
    // Rotate photos through existing frames so even custom crops stay on the board.
    const photos = items.filter((item) => item.type === "image");
    const offset = 1 + Math.floor(Math.random() * (photos.length - 1));
    const palette = colors.filter((color) => color !== bg);
    let slot = offset;
    const next = items.map((item) => {
      if (item.type !== "image") return item;
      const { x, y, w, h } = photos[slot++ % photos.length];
      return {
        ...item,
        x,
        y,
        w,
        h,
        angle: layout === 1 ? 0 : Math.round(Math.random() * 12) - 6,
      };
    });
    save({
      ...board,
      items: next,
      bg: palette[Math.floor(Math.random() * palette.length)],
    });
  }
  function arrange(next: number) {
    if (next === 2) {
      replace(template, next);
      return;
    }
    // Preserve the hand-set angles for a round trip through straight edges.
    const arranged = items.map((it, i) => {
      if (next === 1) return { ...it, tilt: it.angle, angle: 0 };
      const { tilt, ...piece } = it;
      return {
        ...piece,
        angle:
          it.angle || (tilt ?? (it.type === "image" ? [-4, 5, 3][i % 3] : 0)),
      };
    });
    save({ ...board, layout: next, items: arranged });
  }
  function point(e: PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }
  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (preview || busy || drag.current || !e.isPrimary || e.button !== 0)
      return;
    const [x, y] = point(e);
    const i = items.findLastIndex((it) => {
      const dx = (x - it.x - it.w / 2) * W,
        dy = (y - it.y - it.h / 2) * H;
      const angle = (-it.angle * Math.PI) / 180;
      return (
        Math.abs(dx * Math.cos(angle) - dy * Math.sin(angle)) <=
          (it.w * W) / 2 &&
        Math.abs(dx * Math.sin(angle) + dy * Math.cos(angle)) <= (it.h * H) / 2
      );
    });
    pick(i);
    if (i >= 0) {
      drag.current = {
        x: x - items[i].x,
        y: y - items[i].y,
        index: i,
        pointer: e.pointerId,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const [x, y] = point(e);
    stage({
      ...current,
      items: current.items.map((it, i) =>
        i === d.index
          ? {
              ...it,
              x: Math.min(1 - it.w, Math.max(0, x - d.x)),
              y: Math.min(1 - it.h, Math.max(0, y - d.y)),
            }
          : it,
      ),
    });
  }
  function finish(e: PointerEvent<HTMLCanvasElement>) {
    if (drag.current?.pointer !== e.pointerId) return;
    drag.current = null;
    if (moving) save(moving);
    stage(null);
  }
  return (
    <Sheet title="Vision Board Studio" tone={"lilac " + css.editor} wide>
      <div className={css.boardBar}>
        <button disabled={busy} className="under" onClick={close}>
          Choose another aesthetic
        </button>
        <span role="status">{status}</span>
      </div>
      <div className={preview ? "" : "studio"}>
        <div className="stack justify-items-center self-start">
          <div
            className="boardSurface relative shadow-xl w-full"
            style={{
              maxWidth: `min(100%, var(--preview-height, 69svh) * ${W / H})`,
            }}
          >
            <canvas
              aria-label="Vision board"
              className={"w-full " + (preview ? "" : "touch-none cursor-move")}
              ref={canvas}
              width={W}
              height={H}
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={finish}
              onPointerCancel={finish}
              onLostPointerCapture={finish}
            />
            {!preview && selected && (
              <div
                className="absolute pointer-events-none outline-2 outline-dashed outline-purple-800"
                style={{
                  top: selected.y * 100 + "%",
                  left: selected.x * 100 + "%",
                  width: selected.w * 100 + "%",
                  height: selected.h * 100 + "%",
                  transform: "rotate(" + selected.angle + "deg)",
                }}
              />
            )}
            {!preview && !moving && selected?.type === "image" && (
              <button
                className={css.trash}
                disabled={busy}
                aria-label="Delete selected photo"
                onClick={removePiece}
                style={{
                  left:
                    "clamp(0px, calc(" +
                    (selected.x + selected.w) * 100 +
                    "% - 32px), 100% - 44px)",
                  top:
                    "clamp(0px, calc(" +
                    selected.y * 100 +
                    "% - 12px), 100% - 44px)",
                }}
              >
                <Trash2 size={16} aria-hidden />
              </button>
            )}
          </div>
          <div className="actions justify-center">
            <button className="btn alt" onClick={() => show(!preview)}>
              <Eye />
              {preview ? "Edit board" : "Preview"}
            </button>
            <button
              className="btn"
              disabled={!painted || busy || !!moving}
              onClick={() => output(canvas.current!, "Vision-2027")}
            >
              <Download />
              Download PNG
            </button>
          </div>
          {missing && (
            <span role="status">
              A photo couldn’t load. Select it to replace or remove it.
            </span>
          )}
          <p>
            {W} × {H} px
            {!preview && " · Select a piece to edit it, or drag to move it."}
          </p>
        </div>
        {!preview && (
          <fieldset disabled={busy || !!moving} className="panel stack">
            <div className={css.history}>
              <button
                aria-label="Undo"
                disabled={!canUndo}
                onClick={() => history(true)}
              >
                <Undo2 aria-hidden />
                <span>Undo</span>
              </button>
              <button
                aria-label="Redo"
                disabled={!canRedo}
                onClick={() => history(false)}
              >
                <Redo2 aria-hidden />
                <span>Redo</span>
              </button>
              <button
                disabled={!items.some((it) => it.type === "image")}
                onClick={quickEdit}
              >
                <Shuffle aria-hidden />
                Quick edit
              </button>
              <button onClick={() => store(current)}>
                <Check aria-hidden />
                Save
              </button>
            </div>
            <Tabs
              items={["Add", "Edit", "Design"]}
              value={tool}
              change={switchTool}
            />
            {tool === 2 ? (
              <>
                <Field
                  label="Template"
                  items={templates}
                  value={template}
                  change={(t) => replace(t, layout === 2 ? 0 : layout)}
                />
                <Field
                  label="Layout"
                  items={["Scrapbook", "Straight edges", "Blank canvas"]}
                  value={layout}
                  change={arrange}
                />
                <Field
                  label="Canvas size"
                  items={[
                    "Desktop wallpaper",
                    "Mobile wallpaper",
                    "Instagram story",
                    "Square post",
                  ]}
                  value={format}
                  change={(format) => save({ ...board, format })}
                />
                <div
                  role="group"
                  aria-label="Background colours"
                  className={css.colours}
                >
                  {[
                    ["Ivory", "#fcf7ec"],
                    ["Blush", "#f4dce0"],
                    ["Lilac", "#dfd5ec"],
                    ["Sage", "#d9e1d6"],
                    ["Sky", "#dbeaf3"],
                  ].map(([name, color]) => (
                    <button
                      key={name}
                      aria-label={name + " background"}
                      data-hint={name}
                      aria-pressed={bg === color}
                      onClick={() => save({ ...board, bg: color })}
                    >
                      <i style={{ background: color }} />
                    </button>
                  ))}
                </div>
                <label>
                  Background
                  <input
                    type="color"
                    value={bg}
                    onChange={(e) => save({ ...board, bg: e.target.value })}
                  />
                </label>
              </>
            ) : tool === 0 ? (
              <>
                <label className={css.upload}>
                  <ImagePlus aria-hidden />
                  {busy ? "Preparing photo…" : "Upload a photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void upload(f);
                    }}
                  />
                </label>
                <small>Up to 25 MB. Photos stay in this browser.</small>
                <p className="sm:hidden">
                  Tap a piece to edit it. Drag to move it.
                </p>
                <div className="actions">
                  <button
                    className="chip"
                    onClick={() => add("text", "My 2027")}
                  >
                    Add text
                  </button>
                  <button
                    className="chip"
                    onClick={() => add("text", affirm[template])}
                  >
                    Affirmation
                  </button>
                </div>
                <div
                  className={"flex flex-wrap justify-between " + css.stickers}
                >
                  {["✦", "🌙", "🎀", "🦋", "♡", "🌷"].map((s) => (
                    <button
                      key={s}
                      className="text-2xl min-h-11 min-w-11 flex-1"
                      aria-label={"Add sticker " + s}
                      onClick={() => add("sticker", s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div
                  className={"grid grid-cols-3 gap-2 " + css.photoRoll}
                  role="group"
                  aria-label="Photos to add"
                >
                  {Array.from({ length: 15 }, (_, i) => i).map((i) => (
                    <button
                      key={i}
                      aria-label={
                        "Add photo of " +
                        [
                          "coffee",
                          "flowers",
                          "desk",
                          "coast",
                          "hands",
                          "moon",
                          "mountains",
                          "friends",
                          "painting",
                          "waves",
                          "camera",
                          "disco ball",
                          "fern",
                          "window",
                          "letter",
                        ][i]
                      }
                      onClick={() => add("image", muse(167 + i))}
                    >
                      <img
                        loading="lazy"
                        src={muse(167 + i)}
                        alt=""
                        className="aspect-square object-cover"
                      />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                {!selected && (
                  <p>
                    Select a piece on the board or choose one here to move,
                    resize or rotate it.
                  </p>
                )}
                <div className={css.pieceRow}>
                  {items.length > 0 && (
                    <Field
                      label="Edit a piece"
                      items={[
                        "Select a piece",
                        ...items.map(
                          (v, i) =>
                            i +
                            1 +
                            " · " +
                            (v.type === "image"
                              ? "Photo"
                              : v.value.slice(0, 24)),
                        ),
                      ]}
                      value={active + 1}
                      change={(n) => pick(n - 1)}
                    />
                  )}
                  {selected?.type === "image" && (
                    <label className={css.upload}>
                      <ImagePlus aria-hidden />
                      {busy ? "Preparing photo…" : "Replace photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) void upload(f, true);
                        }}
                      />
                    </label>
                  )}
                </div>
                {selected && (
                  <>
                    {selected.type === "text" && (
                      <label>
                        Text
                        <input
                          value={selected.value}
                          maxLength={80}
                          onChange={(e) =>
                            change(active, { value: e.target.value })
                          }
                        />
                      </label>
                    )}
                    {selected.type !== "image" && (
                      <label>
                        Ink
                        <input
                          type="color"
                          value={selected.color}
                          onChange={(e) =>
                            change(active, { color: e.target.value })
                          }
                        />
                      </label>
                    )}
                    <div className={css.sliders}>
                      {(["w", "h", "x", "y", "angle"] as const).map((k, i) => (
                        <label key={k}>
                          {
                            [
                              "Width",
                              "Height",
                              "Horizontal position",
                              "Vertical position",
                              "Rotation",
                            ][i]
                          }
                          <input
                            type="range"
                            min={i === 4 ? -30 : i < 2 ? 0.05 : 0}
                            max={
                              i === 4
                                ? 30
                                : i === 2
                                  ? 1 - selected.w
                                  : i === 3
                                    ? 1 - selected.h
                                    : 1
                            }
                            value={selected[k]}
                            step={i === 4 ? 1 : 0.005}
                            onChange={(e) => {
                              const v = +e.target.value;
                              change(active, {
                                [k]: v,
                                ...(i === 0
                                  ? { x: Math.min(selected.x, 1 - v) }
                                  : i === 1
                                    ? { y: Math.min(selected.y, 1 - v) }
                                    : {}),
                              });
                            }}
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      className={
                        "btn alt " +
                        (selected.type === "image" ? css.deletePhoto : "")
                      }
                      onClick={removePiece}
                    >
                      <Trash2 />
                      Delete piece
                    </button>
                  </>
                )}
              </>
            )}
          </fieldset>
        )}
      </div>
    </Sheet>
  );
}
