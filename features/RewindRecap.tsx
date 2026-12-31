"use client";
import { cardLinks } from "@/lib/shareLinks";
import { insight } from "@/lib/insights";
import { notice } from "@/lib/notice";
import { ShareButton } from "@/components/ShareButton";
import { CopyText } from "@/components/CopyText";
import { useSelection } from "@/components/ReturnPlace";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { muse } from "@/components/Choices";
import {
  cover,
  download,
  lines,
  pdf,
  photo,
  png,
  sans,
  serif,
  surface,
} from "@/lib/export";
import { activities } from "@/lib/navigation";
import { pages, quickPages, type Memory, type Draft } from "./rewind-data";
import s from "./rewind.module.css";

type Entry = { label: string; text: string; illustration?: number };
type Sheet = { prints: Memory[]; blocks: { label: string; rows: string[] }[] };
const body = "550 48px " + serif;
const ink = "#35243e";
const plum = "#734464";
const gold = "#93652d";

function layout(
  ctx: CanvasRenderingContext2D,
  entries: Entry[],
  photos: Memory[],
) {
  const sheets: Sheet[] = [];
  const prints = photos.slice();
  if (!prints.length && entries.length) {
    const choices = entries.flatMap((e) =>
      e.illustration === undefined ? [] : [e.illustration],
    );
    for (const n of [...new Set([...choices, 10, 1, 9])].slice(0, 3))
      prints.push({ src: muse(n), caption: "", date: "" });
  }
  let room = 0;
  function next() {
    const sheet: Sheet = { prints: prints.splice(0, 3), blocks: [] };
    sheets.push(sheet);
    room = sheet.prints.length ? 620 : 1020;
    return sheet;
  }
  let sheet = next();
  ctx.font = body;
  for (const entry of entries) {
    const rows = lines(ctx, entry.text, 890);
    while (rows.length) {
      if (room < 76 + Math.min(2, rows.length) * 54) sheet = next();
      const part = rows.splice(0, Math.floor((room - 76) / 54));
      sheet.blocks.push({ label: entry.label, rows: part });
      room -= 76 + part.length * 54;
    }
  }
  while (prints.length) next();
  return sheets;
}

async function draw(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet,
  page: number,
  count: number,
  quick: boolean,
) {
  const { prints, blocks } = sheet;
  ctx.fillStyle = "#fbf5ea";
  ctx.fillRect(0, 0, 1200, 1500);
  ctx.strokeStyle = "#be9964";
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, 1124, 1424);
  ctx.textAlign = "center";
  ctx.fillStyle = gold;
  ctx.font = "600 22px " + sans;
  ctx.fillText("R E W I N D     ✦     J A N   –   D E C", 600, 115);
  ctx.fillStyle = ink;
  ctx.font = "550 136px " + serif;
  ctx.fillText("My 2026", 600, 255);
  const photoOnly = !blocks.length;
  let missing = false;
  for (const [i, memory] of prints.entries()) {
    const w =
      photoOnly && prints.length === 1
        ? 740
        : photoOnly && prints.length === 2
          ? 440
          : 314;
    const x = 600 + (i - (prints.length - 1) / 2) * (w + 22);
    const y = photoOnly ? 800 + (i % 2) * 55 : 510 + (i % 2) * 15;
    const h = w + (memory.date || memory.caption ? 85 : 34);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate([-0.064, 0.049, -0.037][i]);
    ctx.shadowColor = "#39283e38";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#fffefa";
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.shadowColor = "transparent";
    const side = w - 24;
    try {
      if (!memory.src) throw Error();
      cover(ctx, await photo(memory.src), -side / 2, -h / 2 + 12, side, side);
    } catch {
      missing = true;
      ctx.fillStyle = "#eaddf1";
      ctx.fillRect(-side / 2, -h / 2 + 12, side, side);
      ctx.fillStyle = plum;
      ctx.font = "90px " + serif;
      ctx.fillText("✦", 0, 0);
    }
    ctx.fillStyle = "#e4ce9fa8";
    ctx.fillRect(-62, -h / 2 - 14, 124, 36);
    ctx.fillStyle = ink;
    let size = 28;
    ctx.font = "600 " + size + "px " + serif;
    while (size > 12 && lines(ctx, memory.caption, side).length > 2) {
      size -= 2;
      ctx.font = "600 " + size + "px " + serif;
    }
    const caption = lines(ctx, memory.caption, side);
    for (const [j, row] of caption.slice(0, 2).entries())
      ctx.fillText(row, 0, h / 2 - 64 + j * 29, side);
    ctx.font = "500 18px " + sans;
    ctx.fillStyle = plum;
    ctx.fillText(memory.date, 0, h / 2 - 9, side);
    ctx.restore();
  }
  // Give short answers more of the paper, keeping the pagination metrics
  // for long answers and the full scrapbook unchanged.
  const roomy = quick && blocks.every((b) => b.rows.length === 1);
  const used = blocks.reduce(
    (n, b) => n + (roomy ? 112 : 76) + b.rows.length * 54,
    0,
  );
  let y =
    (prints.length ? 756 : 345) +
    Math.max(0, ((prints.length ? 620 : 1020) - used) / 2);
  if (photoOnly) {
    ctx.font = "italic 54px " + serif;
    ctx.fillStyle = plum;
    ctx.fillText("A few moments to keep", 600, 1340);
  }
  for (const { label, rows } of blocks) {
    const short = blocks.length === 1 && rows.length === 1;
    ctx.font = (roomy ? "600 32px " : short ? "600 30px " : "600 25px ") + sans;
    ctx.fillStyle = plum;
    ctx.fillText("✦   " + label.toUpperCase() + "   ✦", 600, y + 20);
    y += short ? 138 : roomy ? 101 : 76;
    ctx.font = short
      ? "italic 550 108px " + serif
      : roomy
        ? "600 67px " + serif
        : body;
    ctx.fillStyle = ink;
    for (const row of rows) {
      ctx.fillText(row, 600, y, 900);
      y += roomy ? 65 : 54;
    }
  }
  ctx.fillStyle = gold;
  ctx.font = "600 21px " + sans;
  ctx.fillText(
    "H E L L O    2 0 2 7" +
      (count > 1 ? "      /      " + (page + 1) + " of " + count : ""),
    600,
    1421,
  );
  return missing;
}

export default function Recap({
  answers,
  photos,
  savePhotos,
  edit,
  quick = false,
}: {
  quick?: boolean;
  answers: Draft["answers"];
  photos: Memory[];
  savePhotos: (value: Memory[]) => void;
  edit: () => void;
}) {
  const [index, change] = useSelection("recap", 0);
  const [count, total] = useState(1);
  const [combining, combine] = useState(false);
  const [file, prepare] = useState<File>();
  const [error, fail] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, display] = useState<number | null>(null);
  const previous = useRef<number | null>(null);
  const entries = useMemo(
    () =>
      (quick ? quickPages : pages).flatMap((p) => {
        const text = answers[p.id]?.trim();
        return text && p.id !== "release"
          ? [
              {
                label: p.label,
                text,
                illustration: p.photos[p.choices.indexOf(text)],
              },
            ]
          : [];
      }),
    [answers, quick],
  );
  const included = useMemo(() => photos.filter((p) => !p.omitted), [photos]);
  const empty = !entries.length && !included.length;
  const sections = entries.map((e) => [e.label, e.text]);
  const transcript = sections.map((a) => a.join(" · ")).join("\n");
  useEffect(() => {
    if (empty) {
      previous.current = null;
      display(null);
      return;
    }
    let active = true;
    let overlay: HTMLCanvasElement | undefined;
    async function render() {
      await document.fonts.ready;
      if (!active) return;
      // Draw off screen so a slow photo decode cannot paint over a later page.
      const buffer = document.createElement("canvas");
      buffer.width = 1200;
      buffer.height = 1500;
      const ctx = buffer.getContext("2d")!;
      const sheets = layout(ctx, entries, included);
      if (index >= sheets.length) {
        change(0);
        return;
      }
      const sheet = sheets[index];
      const missing = await draw(ctx, sheet, index, sheets.length, quick);
      if (!active) return;
      const blob = await png(buffer);
      if (!active) return;
      const target = canvas.current!;
      // Leave the old page in place until the next image is fully drawn.
      if (
        previous.current !== null &&
        previous.current !== index &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const back = index < previous.current;
        const leaf = document.createElement("canvas");
        overlay = leaf;
        leaf.width = Math.min(target.clientWidth * 2, 860);
        leaf.height = leaf.width * 1.25;
        leaf.setAttribute("aria-hidden", "true");
        leaf.style.transformOrigin = back ? "right center" : "left center";
        leaf.getContext("2d")!.drawImage(target, 0, 0, leaf.width, leaf.height);
        target.after(leaf);
        leaf.animate(
          [
            { transform: "perspective(900px) rotateY(0)", opacity: 1 },
            { offset: 0.65, opacity: 1, boxShadow: "0 4px 24px #23102e44" },
            {
              transform:
                "perspective(900px) rotateY(" + (back ? 86 : -86) + "deg)",
              opacity: 0,
            },
          ],
          { duration: 390, easing: "cubic-bezier(.36,.04,.25,1)" },
        ).onfinish = () => leaf.remove();
      }
      previous.current = index;
      display(index);
      target.getContext("2d")!.drawImage(buffer, 0, 0);
      target.setAttribute(
        "aria-label",
        [
          "My 2026",
          ...sheet.prints.flatMap((p) => [p.caption, p.date]),
          ...sheet.blocks.flatMap((b) => [b.label, ...b.rows]),
        ]
          .filter(Boolean)
          .join(" · "),
      );
      total(sheets.length);
      fail(missing ? "A missing photo has been replaced by a star." : "");
      prepare(
        new File([blob], "Rewind-2026-" + (index + 1) + ".png", {
          type: "image/png",
        }),
      );
    }
    render().catch(() => {
      if (active)
        fail(
          "This page couldn’t be drawn. Try fewer photos or save your writing as a PDF.",
        );
    });
    return () => {
      active = false;
      overlay?.remove();
    };
  }, [index, entries, included, empty, change, quick]);
  function flip(n: number) {
    prepare(undefined);
    fail("");
    change(n);
  }
  async function wholeBook() {
    combine(true);
    try {
      const ctx = surface(1200, count * 1500, "#fbf5ea");
      const sheets = layout(ctx, entries, included);
      for (const [i, sheet] of sheets.entries()) {
        ctx.setTransform(1, 0, 0, 1, 0, i * 1500);
        await draw(ctx, sheet, i, sheets.length, quick);
      }
      download(await png(ctx.canvas), "My-Rewind-2026.png");
    } catch {
      insight("exportFail");
      notice("Try saving individual pages on this device.");
    } finally {
      combine(false);
    }
  }

  return (
    <div className={s.result}>
      {photos.length > 0 && (
        <details>
          <summary>
            Choose photos · {included.length} of {photos.length}
          </summary>
          <div className={s.picker}>
            {photos.map((p, i) => (
              <button
                key={i}
                aria-label={"Include photo " + (i + 1) + " " + p.caption}
                aria-pressed={!p.omitted}
                onClick={() => {
                  savePhotos(
                    photos.map((v, n) =>
                      n === i ? { ...v, omitted: !v.omitted } : v,
                    ),
                  );
                  flip(0);
                }}
              >
                {p.src && (
                  <img
                    src={p.src}
                    alt=""
                    onError={(e) => (e.currentTarget.hidden = true)}
                  />
                )}
                <span>{i + 1}</span>
              </button>
            ))}
          </div>
        </details>
      )}
      {empty ? (
        <>
          <p>
            There’s room for a first memory. Pick a picture or write a line to
            make this page yours.
          </p>
          <button className="btn" onClick={edit}>
            Back to my pages
          </button>
        </>
      ) : (
        <>
          <p>
            {count > 1
              ? "Share shows only the page in view."
              : "Preview the image before you share it."}
          </p>
          {!!error && <p role="status">{error}</p>}
          <div className={s.pageFrame}>
            <canvas
              ref={canvas}
              role="img"
              width="1200"
              height="1500"
              hidden={shown === null}
              aria-label="My 2026"
            />
            {shown === null && !error && (
              <p role="status">Arranging your memories…</p>
            )}
          </div>
          {count > 1 && (
            <div className="actions justify-center">
              <button
                className="under"
                disabled={!index || (!file && !error)}
                onClick={() => flip(index - 1)}
              >
                Previous page
              </button>
              <span aria-live="polite">
                {(shown ?? index) + 1} / {count}
              </span>
              <button
                className="under"
                disabled={index === count - 1 || (!file && !error)}
                onClick={() => flip(index + 1)}
              >
                Next page
              </button>
            </div>
          )}
          <div className="actions justify-center">
            <button
              className="btn"
              disabled={!file}
              onClick={() => file && download(file, file.name)}
            >
              <Download aria-hidden />
              Download PNG
            </button>
            <ShareButton
              link={quick ? cardLinks.quick : cardLinks.rewind}
              className="btn alt"
              file={file}
            />
          </div>
          {/* Keep combined canvases within mobile memory limits. */}
          {count > 1 && count <= 6 && (
            <button
              className="under"
              disabled={combining || !file}
              onClick={wholeBook}
            >
              {combining
                ? "Making your image…"
                : "Download all pages as one image"}
            </button>
          )}
          {!quick && entries.length > 0 && (
            <div className="actions justify-center">
              <button
                className="under"
                onClick={() => pdf("My 2026 reflection", sections)}
              >
                Download journal PDF
              </button>
              <CopyText inline text={transcript} />
            </div>
          )}
        </>
      )}
      {photos.length > 0 && (
        <Link className={s.hint} href={activities.museum.href}>
          Open saved scrapbook
        </Link>
      )}
    </div>
  );
}
