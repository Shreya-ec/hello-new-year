"use client";
import { activities } from "@/lib/navigation";
import { gallerySchema, type Memory } from "./rewind-data";
import styles from "./rewind.module.css";
import { Pencil, Check, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import LetGo from "@/components/LetGo";
import { Sheet, Loading } from "@/components/UI";
import { notice, useProject } from "@/lib/storage";
import { output, surface, cover, photo, serif, sans } from "@/lib/export";
export { Reflect, Wrapped, Journal, Gratitude } from "./Rewind";

export function Leave() {
  return (
    <Sheet title={activities.leave.label} tone="celestial">
      <LetGo custom />
    </Sheet>
  );
}
function Print({ memory, index }: { memory: Memory; index: number }) {
  const [broken, fail] = useState(false);
  if (!memory.src || broken)
    return (
      <p className={styles.missing}>
        Photo unavailable. You can still keep the caption and date.
      </p>
    );
  return (
    <img
      src={memory.src}
      alt={memory.caption || "Memory " + (index + 1)}
      onError={() => fail(true)}
    />
  );
}
export function Museum() {
  const [photos, save, ready] = useProject("museum", gallerySchema, []),
    [busy, set] = useState(false),
    [order, remember] = useState<number[]>([]),
    [expanded, expand] = useState(-1);
  function quickEdit() {
    // Shuffle complete memories, including their dates and captions.
    const indices = photos.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const inverse: number[] = [];
    indices.forEach((n, i) => {
      inverse[n] = i;
    });
    expand(-1);
    remember(inverse);
    save(indices.map((i) => photos[i]));
  }
  function move(i: number, j: number) {
    remember([]);
    expand(j);
    const a = photos.slice();
    a.splice(j, 0, ...a.splice(i, 1));
    save(a);
  }
  async function collage() {
    set(true);
    try {
      const cols = Math.min(3, photos.length),
        w = cols * 780 + 100,
        h = Math.ceil(photos.length / cols) * 920 + 280,
        c = surface(w, h, "#eee5f1");
      c.font = "600 90px " + serif;
      c.fillStyle = "#332546";
      c.fillText("My 2026   ✦", 70, 152);
      for (const [i, v] of photos.entries()) {
        const x = (i % cols) * 780 + 72,
          y = Math.floor(i / cols) * 920 + 220;
        c.fillStyle = "#fffdf7";
        c.fillRect(x, y, 736, 876);
        try {
          if (!v.src) throw Error();
          cover(c, await photo(v.src), x + 28, y + 28, 680, 680);
        } catch {
          c.fillStyle = "#f6e5ea";
          c.fillRect(x + 28, y + 28, 680, 680);
          c.fillStyle = "#765877";
          c.font = "100px " + serif;
          c.fillText("✦", x + 315, y + 405);
        }
        c.fillStyle = "#2b2139";
        c.font = "600 52px " + serif;
        c.fillText(v.caption, x + 28, y + 780, 680);
        c.font = "28px " + sans;
        c.fillText(v.date, x + 28, y + 835);
      }
      await output(c.canvas, "Memory-museum");
    } catch {
      notice("Try a smaller collage.");
    } finally {
      set(false);
    }
  }
  return (
    <Sheet
      title={activities.museum.label}
      tone="rose"
      wide
      sub="Your saved photos, captions and dates."
    >
      {!ready ? (
        <Loading>Opening your scrapbook…</Loading>
      ) : (
        busy && <Loading>Preparing your photos…</Loading>
      )}
      <fieldset className="stack" disabled={!ready || busy} aria-busy={busy}>
        <div className="actions justify-center">
          {ready && !photos.length && (
            <div className="stack text-center">
              <p>
                There’s no saved scrapbook in this browser. Create new photo
                collages in Vision Board Studio.
              </p>
              <Link className="btn" href={activities.vision.href}>
                Open Vision Board Studio
              </Link>
            </div>
          )}
          {photos.length > 1 && (
            <>
              <button className="chip" onClick={quickEdit}>
                Quick edit
              </button>
              {order.length === photos.length && (
                <button
                  className="under"
                  onClick={() => {
                    save(order.map((i) => photos[i]));
                    expand(-1);
                    remember([]);
                  }}
                >
                  Undo
                </button>
              )}
            </>
          )}
          {photos.length > 0 && (
            <button className="btn" onClick={collage}>
              Download collage
            </button>
          )}
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
          {photos.map((p, i) => (
            <div className="memory stack" key={i} data-open={expanded === i}>
              <div className="relative">
                <Print key={p.src} memory={p} index={i} />
                <button
                  className="removeMemory"
                  aria-label={"Remove photo " + (i + 1)}
                  title="Remove photo"
                  onClick={() => {
                    if (confirm("Remove this memory and its caption?")) {
                      remember([]);
                      expand(-1);
                      save(photos.filter((_, j) => i !== j));
                    }
                  }}
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
              <button
                className="editMemory"
                aria-label={
                  (expanded === i ? "Done editing photo " : "Edit photo ") +
                  (i + 1)
                }
                aria-expanded={expanded === i}
                onClick={() => expand(expanded === i ? -1 : i)}
              >
                {expanded === i ? (
                  <>
                    <span>Done</span>
                    <Check aria-hidden size={16} />
                  </>
                ) : (
                  <>
                    <span>
                      {p.caption || "Photo " + (i + 1)}
                      <small>{p.date || "Edit details"}</small>
                    </span>
                    <Pencil size={16} aria-hidden />
                  </>
                )}
              </button>
              {(["caption", "date"] as const).map((key) => (
                <label key={key} className="capitalize">
                  {key}
                  <input
                    type={key === "caption" ? "text" : "date"}
                    maxLength={42}
                    value={p[key]}
                    onChange={(e) =>
                      save(
                        photos.map((v, k) =>
                          k === i ? { ...v, [key]: e.target.value } : v,
                        ),
                      )
                    }
                  />
                </label>
              ))}
              <div className="actions justify-between">
                <button disabled={!i} onClick={() => move(i, i - 1)}>
                  Earlier
                </button>
                <button
                  disabled={i === photos.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  Later
                </button>
              </div>
            </div>
          ))}
        </div>
      </fieldset>
      <div className="actions justify-center mt-6">
        <Link className="under" href={activities.wrapped.href}>
          Return to Rewind
        </Link>
        {!!photos.length && (
          <Link className="btn" href={activities.wrapped.href + "/#recap"}>
            Preview my recap
          </Link>
        )}
      </div>
    </Sheet>
  );
}
