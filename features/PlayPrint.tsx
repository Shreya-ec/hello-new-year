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
    paper: "#fbefeb",
    ink: "#655050",
    title: "#924e60",
    accent: "#935d60",
    pic: 133,
  },
  {
    paper: "#eff3f5",
    ink: "#435968",
    title: "#436580",
    accent: "#567081",
    pic: 134,
  },
  {
    paper: "#eff3e7",
    ink: "#505c49",
    title: "#47664a",
    accent: "#617250",
    pic: 135,
  },
  {
    paper: "#fdf4e9",
    ink: "#685047",
    title: "#995b42",
    accent: "#946146",
    pic: 136,
  },
  {
    paper: "#f6ecf1",
    ink: "#604d59",
    title: "#854661",
    accent: "#8c5a71",
    pic: 137,
  },
  {
    paper: "#f1eff8",
    ink: "#555065",
    title: "#6c5789",
    accent: "#756589",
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

  // A fine inset rule and two small olive sprigs, printed in the same ink.
  c.strokeStyle = accent + "66";
  c.lineWidth = 2.5;
  c.strokeRect(42, 42, c.canvas.width - 84, c.canvas.height - 84);
  function sprig() {
    const stem = new Path2D("M318 421 Q219 380 200 253");
    const leaves = new Path2D(
      "M201 260 Q170 229 195 179 Q217 221 201 260Z " +
        "M213 307 Q165 290 151 246 Q198 258 213 307Z " +
        "M223 329 Q208 278 251 241 Q252 291 223 329Z " +
        "M248 371 Q189 370 160 326 Q217 330 248 371Z " +
        "M266 386 Q249 337 280 301 Q290 351 266 386Z " +
        "M294 409 Q255 431 205 400 Q257 385 294 409Z",
    );
    c.save();
    c.lineWidth = 3;
    c.fillStyle = accent + "70";
    for (let side = 0; side < 2; side++) {
      c.stroke(stem);
      c.fill(leaves);
      c.translate(cx * 2, 0);
      c.scale(-1, 1);
    }
    c.restore();
  }

  // Keep whole words together and balance the last line against the others.
  function paragraph(
    text: string,
    center: number,
    size: number,
    maxLines: number,
  ) {
    let rows;
    do {
      c.font = "420 " + size + "px " + sans;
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
    c.font = "600 32px " + sans;
    c.letterSpacing = "4px";
    c.fillText(text, cx, y);
    c.restore();
  }
  if (image) {
    sprig();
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
  c.fillStyle = accent + "80";
  c.fillRect(cx - 100, 1132, 200, 2);
  label("YOUR FIRST MOVE", 1205);
  paragraph(goal, 1299, 45, 2);
  label("FOR THE BUCKET LIST", 1400);
  paragraph(idea, 1494, 45, 2);
  c.fillStyle = title;
  fitted(affirmation, 1640, 63, true);
  label("WHAT’S YOUR 2027 ERA?", 1764);
  c.fillStyle = accent;
  c.font = "420 34px " + sans;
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
        era && document.fonts.load("420 50px " + sans),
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
      if (era) {
        drawEra(c, era, image, palette);
        // Prepare one PNG before the tap so sharing stays inside the user gesture.
        const blob = await png(c.canvas);
        if (!active) return;
        setStory(new File([blob], file + ".png", { type: "image/png" }));
      } else {
        frame(38, 22, 4);
        frame(53, 16, 1.6);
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
