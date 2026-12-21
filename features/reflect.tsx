"use client";
import { activities } from "@/lib/navigation";
import { gallerySchema, type Memory } from "./rewind-data";
import styles from "./rewind.module.css";
import Link from "next/link";
import { useState } from "react";
import LetGo from "@/components/LetGo";
import { Images } from "lucide-react";
import { Sheet, Entry, Loading } from "@/components/UI";
import { notice, strings, useProject } from "@/lib/storage";
import {
  pdf,
  readPhoto,
  output,
  surface,
  cover,
  photo,
  serif,
  sans,
} from "@/lib/export";
export { Reflect, Wrapped, Journal } from "./Rewind";

export function Gratitude() {
  const [a, save, ready] = useProject("thanks", strings, []);
  return (
    <Sheet
      title={activities.thanks.label}
      sub="Who or what made today a little kinder? Save a dated note in your private gratitude journal."
      tone="rose"
    >
      <div className="panel stack journalEntry">
        {!ready && <Loading>Opening your journal…</Loading>}
        {ready && (
          <Entry
            label="Save a thought"
            placeholder="Today I’m grateful for…"
            add={async (s) => {
              if (
                await save([
                  new Date().toLocaleDateString() + "  ·  " + s,
                  ...a,
                ])
              )
                notice("Thought added to your journal");
            }}
          />
        )}
        {ready && !a.length && (
          <p className="emptyHint">
            Your thoughts will collect here. Save one to start a downloadable
            journal.
          </p>
        )}
        {!!a.length && (
          <button
            className="under"
            onClick={() =>
              pdf(
                "Small kindnesses",
                a.map((s) => ["✦", s]),
              )
            }
          >
            Download gratitude journal
          </button>
        )}
        {a.map((s, i) => (
          <p className="border-t pt-4" key={i}>
            {s}
          </p>
        ))}
      </div>
      <div className="text-center mt-6">
        <Link className="under" href={activities.wrapped.href}>
          Return to Rewind
        </Link>
      </div>
    </Sheet>
  );
}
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
    [busy, set] = useState(false);
  async function add(files: File[]) {
    if (!files.length) return;
    set(true);
    try {
      const batch = await Promise.all(
        files.map(async (file) => ({
          src: await readPhoto(file),
          caption: "",
          date: "",
        })),
      );
      await save([...photos, ...batch]);
    } catch {
      notice("Choose a readable photo under 25 MB.");
    } finally {
      set(false);
    }
  }
  function move(i: number, j: number) {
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
      sub="Build a gallery of up to twelve moments. Your photos stay on this device."
    >
      {!ready ? (
        <Loading>Opening your scrapbook…</Loading>
      ) : (
        busy && <Loading>Preparing your photos…</Loading>
      )}
      <fieldset className="stack" disabled={!ready || busy} aria-busy={busy}>
        <div className="actions justify-center">
          {ready && !photos.length && (
            <div className="emptyAlbum">
              <div className="samplePrints" aria-hidden>
                <img src="/muse7.webp" alt="" />
                <img src="/muse10.webp" alt="" />
              </div>
              <div>
                <h2>Which moment comes to mind first?</h2>
                <p>
                  Choose a photo, add a date or caption, then arrange your
                  memories into a collage.
                </p>
              </div>
            </div>
          )}
          {photos.length < 12 && (
            <label className="btn choosePhotos">
              <Images aria-hidden />
              Add photos
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length > 12 - photos.length)
                    notice(
                      "Choose up to " + (12 - photos.length) + " more photos.",
                    );
                  else add(files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          {photos.length > 0 && (
            <button className="btn" onClick={collage}>
              Download collage
            </button>
          )}
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((p, i) => (
            <div className="memory stack" key={i}>
              <Print key={p.src} memory={p} index={i} />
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
                <button onClick={() => save(photos.filter((_, j) => i !== j))}>
                  Remove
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
