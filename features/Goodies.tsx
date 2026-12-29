"use client";
import { activities } from "@/lib/navigation";
import { useState, useRef, useEffect } from "react";
import { useSelection } from "@/components/ReturnPlace";
import css from "./create.module.css";
import { Sheet, Tabs } from "@/components/UI";
import { output, cover, photo, serif, sans, lines } from "@/lib/export";
import { notice } from "@/lib/storage";
const options = [
  "Wallpaper",
  "Calendar",
  "Habit tracker",
  "Affirmation",
  "Planner",
  "Social template",
];
const heights = [3120, 2036, 2036, 1800, 2036, 2560];
const affirmations = [
  "I am allowed\nto take my time.",
  "I can begin\nagain today.",
];
const template = [
  "My 2027",
  "My word for the year",
  "A place I’ll go",
  "Something I’ll learn",
  "A promise to myself",
  "",
  "",
  "",
  "",
];
function usePrint(
  ref: React.RefObject<HTMLCanvasElement | null>,
  index: number,
  source: number,
  mini = false,
  copy?: string[],
) {
  const [ready, loaded] = useState(false);
  useEffect(() => {
    let active = true;
    loaded(false);
    async function render() {
      const backgrounds: Record<number, string[]> = {
        0: ["/sky.webp", "/muse0.webp"],
        3: ["/muse164.webp", "/muse165.webp"],
        5: ["/muse146.webp", "/muse166.webp"],
      };
      const background = backgrounds[index]?.[source];
      const img = background ? await photo(background) : null;
      await Promise.all([
        document.fonts.load("600 80px " + serif),
        document.fonts.load("500 38px " + sans),
      ]);
      if (!active) return;
      const canvas = ref.current!,
        w = 1440,
        h = heights[index],
        c = canvas.getContext("2d")!;
      canvas.width = mini ? 240 : w;
      canvas.height = mini ? Math.round(h / 6) : h;
      c.scale(canvas.width / w, canvas.height / h);
      const ink = source ? "#522f24" : "#2e2247";
      c.fillStyle = source ? "#fff7ed" : "#f5effc";
      c.fillRect(0, 0, w, h);
      if (img) {
        cover(c, img, 0, 0, w, h);
        c.fillStyle = source ? "#24150b66" : "#15122c33";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#fffaf1";
        c.strokeStyle = "#fff9e3";
        c.lineWidth = 3;
        c.strokeRect(60, 60, w - 120, h - 120);
      } else {
        c.fillStyle = ink;
        c.strokeStyle = ink;
      }
      c.textAlign = "center";
      function text(s: string, y: number, size: number, x = 720, font = serif) {
        c.font = "600 " + size + "px " + font;
        c.fillText(s, x, y, 1160);
      }
      function paragraph(
        value: string,
        y: number,
        size: number,
        space: number,
        font = serif,
      ) {
        let rows: string[];
        do {
          c.font = "600 " + size + "px " + font;
          rows = lines(c, value.trim().replace(/\n{3,}/g, "\n\n"), 1110);
          if (rows.length * size * 1.18 <= space) break;
          size -= 2;
        } while (size > 12);
        c.textBaseline = "middle";
        rows.forEach((row, i) =>
          text(
            row,
            y + (i - (rows.length - 1) / 2) * size * 1.18,
            size,
            720,
            font,
          ),
        );
        c.textBaseline = "alphabetic";
      }
      text("✦    H E L L O    2 0 2 7    ✦", h - 115, 30, 720, sans);
      if (!index) {
        text("2027", h * 0.51, 330);
        text("A thousand possibilities.", h * 0.56, 89);
      }
      if (index === 1) {
        text("2027", 225, 195);
        for (let m = 0; m < 12; m++) {
          const x = 282 + (m % 3) * 438,
            y = 380 + Math.floor(m / 3) * 390;
          text(
            new Date(2027, m, 1).toLocaleString("en", { month: "long" }),
            y,
            52,
            x,
          );
          const start = new Date(2027, m, 1).getDay(),
            days = new Date(2027, m + 1, 0).getDate();
          Array.from("SMTWTFS").forEach((s, i) =>
            text(s, y + 55, 22, x + (i - 3) * 52, sans),
          );
          for (let d = 0; d < days; d++) {
            const k = d + start;
            text(
              String(d + 1),
              y + 101 + Math.floor(k / 7) * 41,
              26,
              x + ((k % 7) - 3) * 52,
              sans,
            );
          }
        }
      }
      if (index === 2) {
        text("Habit tracker", 200, 120);
        text("M O N T H    ____________________", 310, 30, 720, sans);
        for (let j = 0; j < 4; j++) {
          const y = 475 + j * 345;
          text("Habit   _________________________________________", y, 44);
          for (let i = 0; i < 31; i++) {
            const x = 130 + (i % 16) * 78,
              t = y + 50 + Math.floor(i / 16) * 91;
            c.strokeRect(x - 30, t, 60, 67);
            text(String(i + 1), t + 26, 19, x, sans);
          }
        }
      }
      if (index === 3) {
        text("✦", 425, 100);
        paragraph(copy?.[0] ?? affirmations[source], 980, 143, 970);
      }
      if (index === 4 || index === 5) {
        const social = copy ?? template;
        if (index === 4) text("My week", 290, 158);
        else paragraph(social[0], 256, 158, 266);
        const labels =
          index === 4
            ? [
                "Three priorities",
                "Time for myself",
                "People to call",
                "Notes for next week",
              ]
            : social.slice(1, 5);
        labels.forEach((s, i) => {
          const y = 490 + i * (index === 4 ? 330 : 450);
          if (index === 4) text(s, y, 65);
          else paragraph(s, y, 65, 144);
          if (index === 5 && social[i + 5].trim()) {
            paragraph(social[i + 5], y + 205, 54, 248, sans);
            return;
          }
          for (let j = 1; j <= 3; j++) {
            c.beginPath();
            c.moveTo(170, y + j * 76);
            c.lineTo(1270, y + j * 76);
            c.stroke();
          }
        });
      }
      loaded(true);
    }
    render().catch(() => notice("Unable to create this design. Please retry."));
    return () => {
      active = false;
    };
  }, [index, source, mini, ref, copy]);
  return ready;
}
export function MiniPrint({
  index,
  source = 0,
}: {
  index: number;
  source?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  usePrint(ref, index, source, true);
  return (
    <canvas
      width="240"
      height={Math.round(heights[index] / 6)}
      ref={ref}
      aria-hidden
    />
  );
}
export function Goodies() {
  const [index, pick] = useSelection("print", 0),
    [source, set] = useSelection("palette", 0),
    ref = useRef<HTMLCanvasElement>(null),
    [affirmation, write] = useState<string[]>(),
    [social, edit] = useState(template),
    [field, select] = useState(1),
    ready = usePrint(
      ref,
      index,
      source,
      false,
      index === 3 ? affirmation : index === 5 ? social : undefined,
    );
  function update(n: number, value: string) {
    edit((old) => old.map((v, i) => (i === n ? value : v)));
  }

  const download = (
    <button
      className="btn col-span-full justify-self-center"
      disabled={
        !ready ||
        (index === 3 && affirmation !== undefined && !affirmation[0].trim())
      }
      onClick={() => output(ref.current!, "2027-" + options[index])}
    >
      Download PNG
    </button>
  );
  return (
    <Sheet
      title={activities.goodies.label}
      tone="lilac"
      sub="Pick a design to print or keep on your screen."
      wide
    >
      <div className={css.gallery}>
        <div className={css.prints} role="group" aria-label="Choose a download">
          {options.map((label, i) => (
            <button
              key={label}
              aria-pressed={i === index}
              onClick={() => pick(i)}
            >
              <MiniPrint index={i} source={source} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className={css.printDetail + " revealContent"} key={index}>
          <canvas
            ref={ref}
            aria-label={options[index] + " preview"}
            className={css.fullPrint}
          />
          <div className="stack text-center">
            <h2 aria-live="polite">{options[index]}</h2>
            <p>1440 × {heights[index]} px</p>
            <Tabs items={["Dusk", "Morning"]} value={source} change={set} />
            {index !== 3 && index !== 5 && download}
          </div>
          {index === 3 && (
            <label className={css.copy}>
              Edit affirmation
              <textarea
                rows={2}
                maxLength={160}
                value={affirmation?.[0] ?? affirmations[source]}
                onChange={(e) => write([e.target.value])}
              />
            </label>
          )}
          {index === 5 && (
            <div className={css.copy}>
              <label>
                Title
                <input
                  value={social[0]}
                  maxLength={36}
                  onChange={(e) => update(0, e.target.value)}
                />
              </label>
              <label>
                Edit section
                <select
                  value={field}
                  onChange={(e) => select(Number(e.target.value))}
                >
                  {social.slice(1, 5).map((v, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1} · {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Prompt
                <input
                  maxLength={60}
                  value={social[field]}
                  onChange={(e) => update(field, e.target.value)}
                />
              </label>
              <label>
                Your answer (optional)
                <input
                  maxLength={128}
                  value={social[field + 4]}
                  onChange={(e) => update(field + 4, e.target.value)}
                />
              </label>
            </div>
          )}
          {(index === 3 || index === 5) && download}
        </div>
      </div>
    </Sheet>
  );
}
