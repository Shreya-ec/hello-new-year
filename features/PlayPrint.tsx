import { cardLinks } from "@/lib/shareLinks";
import { ShareButton } from "@/components/ShareButton";
import { CopyText } from "@/components/CopyText";
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { output, lines, cover, photo, serif, sans } from "@/lib/export";
import { notice } from "@/lib/storage";
import { signPaths, signs } from "./PlayArt";
import s from "./play.module.css";

const prints = [
  ["#ffe1d7", "#702740", 133],
  ["#cce9f1", "#163c61", 134],
  ["#d9e6ae", "#2c492d", 135],
  ["#ffd799", "#8c2a14", 136],
  ["#ffbfc9", "#75143a", 137],
  ["#e3daf9", "#35245a", 138],
] as const;
const nights = ["#282045", "#672440", "#203d54"];

type PrintProps = { id: number; era?: string; message: string };
export function PlayPrint({ id, era, message }: PrintProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const title = era ? era + " Era" : "My 2027 fortune · " + signs[id];
  const footer = era ? "HELLO 2027" : "JUST FOR FUN   ✦   HELLO 2027";
  const file = era ? "My-2027-era" : "My-2027-fortune";
  useEffect(() => {
    let active = true;
    async function paint() {
      const [paper, ink, pic] = prints[id];
      const [image] = await Promise.all([
        era ? photo("/muse" + pic + ".webp") : null,
        document.fonts.load("600 110px " + serif),
        document.fonts.load("italic 600 110px " + serif),
        document.fonts.load("600 45px " + sans),
      ]);
      if (!active || !ref.current) return;
      const c = ref.current.getContext("2d")!;
      const colour = image ? ink : "#ffdb95";
      c.fillStyle = image ? paper : nights[id];
      c.fillRect(0, 0, 1200, 1500);
      c.textAlign = "center";
      c.strokeStyle = c.fillStyle = colour;
      function frame(m: number, r: number, width: number) {
        c.lineWidth = width;
        c.beginPath();
        c.roundRect(m, m, 1200 - 2 * m, 1500 - 2 * m, r);
        c.stroke();
      }
      function star(x: number, y: number, a: number) {
        c.save();
        c.translate(x, y);
        c.scale(a / 50, a / 50);
        c.fill(new Path2D("M0 -65Q3 -3 50 0Q3 3 0 65Q-3 3 -50 0Q-3 -3 0 -65"));
        c.restore();
      }
      frame(38, 22, 4);
      frame(53, 16, 1.6);
      for (const x of [113, 1087]) for (const y of [121, 1379]) star(x, y, 34);
      c.font = "600 36px " + sans;
      c.fillText(
        image ? "M Y   2 0 2 7   E R A" : "A   2 0 2 7   F O R T U N E",
        600,
        161,
      );
      if (image) {
        c.beginPath();
        c.roundRect(308, 236, 584, 610, [292, 292, 16, 16]);
        c.save();
        c.clip();
        cover(c, image, 308, 236, 584, 610);
        c.restore();
        c.beginPath();
        c.roundRect(290, 218, 620, 646, [310, 310, 26, 26]);
        c.lineWidth = 3;
        c.stroke();
        for (const x of [182, 1018]) {
          star(x, 605, 60);
          star(x + 38, 477, 20);
          star(x - 20, 733, 13);
        }
        c.font = "italic 600 155px " + serif;
        c.fillText(era!, 600, 1048, 1000);
        c.font = "600 53px " + sans;
        c.fillText(message, 600, 1190, 1000);
      } else {
        c.save();
        c.translate(600, 485);
        c.beginPath();
        c.arc(0, 0, 183, 0, 2 * Math.PI);
        c.stroke();
        for (let i = 0; i < 80; i++) {
          c.rotate(Math.PI / 40);
          c.fillRect(-1, 194, 2, i % 2 ? 29 : 55);
        }
        c.translate(-140, -140);
        c.scale(2.8, 2.8);
        c.fill(new Path2D(signPaths[id]), "evenodd");
        c.restore();
        for (const x of [230, 970]) {
          star(x, 494, 50);
          star(x + 60, 340, 13);
          star(x - 48, 595, 20);
        }
        c.font = "600 36px " + sans;
        c.fillText("THE " + signs[id].toUpperCase(), 600, 823);
        c.font = "600 78px " + serif;
        c.fillStyle = "#fff7e6";
        const rows = lines(c, message, 930);
        rows.forEach((row, i) =>
          c.fillText(row, 600, 1090 + 90 * (i - (rows.length - 1) / 2)),
        );
        c.fillStyle = colour;
      }
      c.fillRect(480, 1295, 240, 2);
      c.font = "600 33px " + sans;
      c.fillText(footer, 600, 1390);
      setReady(true);
    }
    paint().catch(() =>
      notice("Could not draw the print. Try copying the text instead."),
    );
    return () => {
      active = false;
    };
  }, [id, era, message, footer]);
  return (
    <div className={s.print}>
      <canvas
        ref={ref}
        role="img"
        aria-label={[title, message, footer].join(". ")}
        width={1200}
        height={1500}
      />
      <div className={s.tools}>
        <button
          className="btn"
          disabled={!ready}
          onClick={() => output(ref.current!, file)}
        >
          <Download /> Download PNG
        </button>
        <ShareButton
          link={era ? cardLinks.era : cardLinks.fortune}
          className="btn alt"
          canvas={ref}
          name={file}
          disabled={!ready}
        />
        <CopyText text={[title, message, footer].join("\n")} />
      </div>
    </div>
  );
}
