import { cardLinks, type GameName } from "@/lib/shareLinks";
import { ShareButton } from "@/components/ShareButton";
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { CopyText } from "@/components/CopyText";
import { lines, output, sans, serif } from "@/lib/export";
import s from "./play.module.css";

export type PartyRow =
  | { kind: "award"; name: string; award: string }
  | { kind: "vote"; options: string[]; counts: number[] }
  | { kind: "memory"; question: string; correct: boolean };

function caption(row: PartyRow) {
  if (row.kind === "award") return row.name + " — most likely to " + row.award;
  if (row.kind === "memory")
    return (row.correct ? "Got it" : "Missed it") + " · " + row.question;
  return (
    (row.counts[0] === row.counts[1] ? "Split vote · " : "") +
    row.options
      .map((option, i) => option + " (" + row.counts[i] + ")")
      .join(" vs ")
  );
}

function paint(
  c: CanvasRenderingContext2D,
  title: string,
  rows: PartyRow[],
  summary: string,
) {
  const navy = "#221738",
    cream = "#fff6e5",
    pink = "#ffb2b9",
    gold = "#ffda86";
  const poll = rows[0].kind === "vote";
  const ink = poll ? cream : navy,
    accent = poll ? gold : "#9c2947";
  c.fillStyle = poll ? navy : cream;
  c.fillRect(0, 0, 1080, 1920);
  c.strokeStyle = accent;
  c.lineWidth = 3;
  c.strokeRect(30, 30, 1020, 1860);
  c.textAlign = "center";
  c.fillStyle = accent;
  c.font = "700 32px " + sans;
  c.fillText("✦     H E L L O    2 0 2 7     ✦", 540, 97);
  c.font = "italic 700 112px " + serif;
  c.fillStyle = ink;
  c.fillText(title + (poll ? "?" : ""), 540, 215, 930);
  c.fillStyle = accent;
  c.font = "700 39px " + sans;
  c.fillText(summary, 540, 290);
  const step = Math.min(335, 1470 / rows.length);
  const start = 1080 - (step * rows.length) / 2;
  function wrap(text: string, x: number, y: number, width: number) {
    let size = 37;
    c.font = "600 " + size + "px " + sans;
    let parts = lines(c, text, width);
    while (parts.length > 2 && size > 28) {
      c.font = "600 " + --size + "px " + sans;
      parts = lines(c, text, width);
    }
    parts.forEach((line, i) =>
      c.fillText(line, x, y + 13 + (i - (parts.length - 1) / 2) * 42, width),
    );
  }
  rows.forEach((row, i) => {
    const y = start + step * i;
    c.fillStyle = accent;
    c.fillRect(88, y, 904, 2);
    c.fillStyle = poll ? navy : cream;
    c.fillRect(488, y - 21, 104, 42);
    c.fillStyle = accent;
    c.font = "700 30px " + sans;
    c.fillText("0" + (i + 1), 540, y + 11);
    if (row.kind === "vote") {
      const [a, b] = row.counts,
        ratio = a / (a + b);
      const mid = y + step / 2;
      c.fillStyle = gold;
      c.fillRect(90, mid - 7, 900 * ratio, 14);
      c.fillStyle = pink;
      c.fillRect(90 + 900 * ratio, mid - 7, 900 * (1 - ratio), 14);
      row.options.forEach((option, j) => {
        const cy = mid + (j ? 1 : -1) * 58;
        c.fillStyle = j ? pink : gold;
        c.font = "700 48px " + sans;
        c.fillText(String(row.counts[j]), 132, cy + 16, 86);
        c.textAlign = "left";
        c.fillStyle = ink;
        wrap(option, 205, cy, 785);
        c.textAlign = "center";
      });
    } else {
      const mid = y + step / 2;
      c.font = "italic 700 60px " + serif;
      c.fillText(
        row.kind === "award" ? row.name : row.correct ? "Got it" : "Missed it",
        540,
        mid - 13,
        892,
      );
      c.fillStyle = ink;
      wrap(row.kind === "award" ? row.award : row.question, 540, mid + 40, 906);
    }
  });
  c.fillStyle = accent;
  c.font = "700 30px " + sans;
  c.fillText(
    poll
      ? "OUR VOTES     /     A   vs   B"
      : "NEW YEAR’S EVE     /     THE PARTY EDITION",
    540,
    1840,
  );
}

export function PartyPrint({
  title,
  rows,
}: {
  title: GameName;
  rows: PartyRow[];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const score = rows.filter((r) => r.kind === "memory" && r.correct).length;
  const ties = rows.filter(
    (r) => r.kind === "vote" && r.counts[0] === r.counts[1],
  ).length;
  const summary =
    rows[0].kind === "vote"
      ? rows.length +
        (rows.length === 1 ? " dilemma  ·  " : " dilemmas  ·  ") +
        ties +
        " " +
        (ties === 1 ? "tie" : "ties")
      : rows[0].kind === "memory"
        ? score + " out of " + rows.length + " matches"
        : "Our group awards";
  const text = [title, summary, ...rows.map(caption)].join("\n");
  const file = "Hello-2027-" + title.toLowerCase().replaceAll(" ", "-");
  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      const c = ref.current?.getContext("2d");
      if (!active || !c) return;
      paint(c, title, rows, summary);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [title, rows, summary]);
  return (
    <div className={s.print}>
      <canvas
        ref={ref}
        role="img"
        width={1080}
        height={1920}
        aria-label={text}
      />
      <div className={s.tools}>
        <button
          className="btn"
          disabled={!ready}
          onClick={() => output(ref.current!, file)}
        >
          <Download />
          Download PNG
        </button>
        <ShareButton
          link={cardLinks.game(title)}
          className="btn alt"
          canvas={ref}
          name={file}
          disabled={!ready}
        />
        <CopyText text={text} />
      </div>
    </div>
  );
}
