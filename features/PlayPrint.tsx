import { cardLinks } from "@/lib/shareLinks";
import { ShareButton } from "@/components/ShareButton";
import { CopyText } from "@/components/CopyText";
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import {
  download,
  output,
  png,
  lines,
  cover,
  photo,
  serif,
  sans,
} from "@/lib/export";
import { notice } from "@/lib/storage";
import { signPaths, signs } from "./PlayArt";
import s from "./play.module.css";

const prints = [
  {
    paper: "#ffe1d7",
    ink: "#442739",
    title: "#ac2453",
    accent: "#69448c",
    pic: 133,
  },
  {
    paper: "#cce9f1",
    ink: "#142f42",
    title: "#094e96",
    accent: "#9c3921",
    pic: 134,
  },
  {
    paper: "#d9e6ae",
    ink: "#293522",
    title: "#006144",
    accent: "#91333e",
    pic: 135,
  },
  {
    paper: "#ffd799",
    ink: "#38282b",
    title: "#3932a4",
    accent: "#ac2818",
    pic: 136,
  },
  {
    paper: "#ffbfc9",
    ink: "#351d36",
    title: "#9c0648",
    accent: "#492796",
    pic: 137,
  },
  {
    paper: "#e3daf9",
    ink: "#312b47",
    title: "#6735a3",
    accent: "#04605e",
    pic: 138,
  },
] as const;
const nights = ["#282045", "#672440", "#203d54"];

type Era = readonly [
  name: string,
  description: string,
  goal: string,
  affirmation: string,
  idea: string,
];
type PrintProps = { id: number } & (
  { era: Era; message?: never } | { era?: never; message: string }
);

const script = '"Pinyon Script", cursive';

function drawEra(
  c: CanvasRenderingContext2D,
  era: Era,
  image: HTMLImageElement | null,
  { title, ink, accent }: (typeof prints)[number],
) {
  const [name, description, goal, affirmation, idea] = era;
  const cx = c.canvas.width / 2;
  const width = 870;

  // Keep whole words together and balance the last line against the others.
  function paragraph(
    text: string,
    center: number,
    size: number,
    maxLines: number,
  ) {
    let rows;
    do {
      c.font = "500 " + size + "px " + sans;
      rows = lines(c, text, width);
      if (rows.length <= maxLines) break;
      size--;
    } while (size > 0);
    let low = width * 0.7,
      high = width;
    while (rows.length > 1 && high - low > 10) {
      const mid = (low + high) / 2;
      const shorter = lines(c, text, mid);
      if (shorter.length > rows.length) low = mid;
      else {
        high = mid;
        rows = shorter;
      }
    }
    c.fillStyle = ink;
    rows.forEach((row, i) =>
      c.fillText(row, cx, center + (i - (rows.length - 1) / 2) * size * 1.29),
    );
  }
  function fitted(text: string, y: number, size: number, italic = false) {
    do {
      c.font = (italic ? "italic " : "") + "600 " + size + "px " + serif;
      size--;
    } while (c.measureText(text).width > 900 && size > 0);
    c.fillText(text, cx, y);
  }
  function label(text: string, y: number) {
    c.save();
    c.fillStyle = accent;
    c.font = "700 32px " + sans;
    c.letterSpacing = "4px";
    c.fillText(text, cx, y);
    c.restore();
  }
  if (image) {
    c.save();
    c.beginPath();
    c.roundRect(361, 112, 358, 332, [179, 179, 12, 12]);
    c.clip();
    cover(c, image, 361, 112, 358, 332);
    c.restore();
    c.beginPath();
    c.roundRect(347, 98, 386, 360, [193, 193, 20, 20]);
    c.lineWidth = 3;
    c.stroke();
  } else {
    // A missing photo must not prevent someone sharing their result.
    fitted("Hello 2027", 335, 122, true);
  }
  c.fillStyle = accent;
  c.font = "82px " + script;
  c.fillText("Welcome to your", cx, 557);
  c.fillStyle = title;
  fitted(name + " Era", 718, 145);
  paragraph(description, 944, 50, 5);
  c.fillStyle = accent;
  c.fillRect(cx - 100, 1132, 200, 2);
  label("YOUR FIRST MOVE", 1205);
  paragraph(goal, 1299, 45, 2);
  label("FOR THE BUCKET LIST", 1400);
  paragraph(idea, 1494, 45, 2);
  c.fillStyle = title;
  fitted(affirmation, 1640, 63, true);
  label("WHAT’S YOUR 2027 ERA?", 1764);
  c.fillStyle = ink;
  c.font = "500 34px " + sans;
  c.fillText(cardLinks.era.url.replace(/^https:\/\//, ""), cx, 1817, width);
}

export function PlayPrint({ id, era, message }: PrintProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [story, setStory] = useState<File>();
  const title = era
    ? "Welcome to your " + era[0] + " Era"
    : "My 2027 fortune · " + signs[id];
  const footer = "JUST FOR FUN   ✦   HELLO 2027";
  const description = era
    ? [
        title,
        era[1],
        "Your first move: " + era[2],
        "For the bucket list: " + era[4],
        era[3],
      ].join(" ")
    : [title, message, footer].join(". ");
  const file = era ? "My-2027-era" : "My-2027-fortune";
  useEffect(() => {
    let active = true;
    async function paint() {
      const palette = prints[id];
      const [image] = await Promise.all([
        era ? photo("/muse" + palette.pic + ".webp").catch(() => null) : null,
        era && document.fonts.load("82px " + script),
        era && document.fonts.load("500 50px " + sans),
        era && document.fonts.load("700 32px " + sans),
        document.fonts.load("600 110px " + serif),
        document.fonts.load("italic 600 110px " + serif),
        document.fonts.load("600 45px " + sans),
      ]);
      if (!active || !ref.current) return;
      const c = ref.current.getContext("2d")!;
      const { width, height } = c.canvas;
      const colour = era ? palette.title : "#ffdb95";
      c.fillStyle = era ? palette.paper : nights[id];
      c.fillRect(0, 0, width, height);
      c.textAlign = "center";
      c.strokeStyle = c.fillStyle = colour;
      function frame(m: number, r: number, weight: number) {
        c.lineWidth = weight;
        c.beginPath();
        c.roundRect(m, m, width - 2 * m, height - 2 * m, r);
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
      if (era) {
        if (image) {
          for (const x of [200, 880]) {
            star(x, 316, 60);
            star(x + 42, 216, 19);
            star(x - 35, 401, 15);
          }
        }
        drawEra(c, era, image, palette);
        // Prepare one PNG before the tap so sharing stays inside the user gesture.
        const blob = await png(c.canvas);
        if (!active) return;
        setStory(new File([blob], file + ".png", { type: "image/png" }));
      } else {
        for (const x of [113, 1087])
          for (const y of [121, 1379]) star(x, y, 34);
        c.font = "600 36px " + sans;
        c.fillText("A   2 0 2 7   F O R T U N E", 600, 161);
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
        c.fillRect(480, 1295, 240, 2);
        c.font = "600 33px " + sans;
        c.fillText(footer, 600, 1390);
      }
      setReady(true);
    }
    paint().catch(() =>
      notice("Could not prepare the card. Please try again."),
    );
    return () => {
      active = false;
    };
  }, [id, era, message, footer, file]);
  return (
    <div className={s.print}>
      <canvas
        ref={ref}
        role="img"
        aria-label={description}
        width={era ? 1080 : 1200}
        height={era ? 1920 : 1500}
      />
      <div className={s.tools}>
        <button
          className="btn"
          disabled={!ready}
          onClick={() =>
            story ? download(story, story.name) : output(ref.current!, file)
          }
        >
          <Download /> Download PNG
        </button>
        <ShareButton
          link={era ? cardLinks.era : cardLinks.fortune}
          className="btn alt"
          {...(era ? { file: story } : { canvas: ref, name: file })}
          disabled={!ready}
        />
        {!era && <CopyText text={[title, message, footer].join("\n")} />}
      </div>
    </div>
  );
}
