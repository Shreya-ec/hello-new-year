import { lines, photo, png, sans, serif } from "./export";
import { publicSite } from "./site";

const script = '"Pinyon Script",cursive';
const papers = ["#fff6df", "#f6d9e0", "#e5def8", "#f9ecbd"];

// Keep the wording and order. Distribute the last few notes so no slide is a singleton.
export function groupWishes(messages: string[]) {
  const pages: string[][] = [];
  for (let i = 0; i < messages.length;) {
    const left = messages.length - i;
    const weight = (n: number) =>
      messages.slice(i, i + n).reduce((sum, m) => sum + m.length, 0);
    let count =
      left <= 3 ? left : weight(4) <= 310 ? 4 : weight(3) <= 400 ? 3 : 2;
    if (left - count === 1) count--;
    pages.push(messages.slice(i, i + count));
    i += count;
  }
  return pages;
}

function stationery(
  c: CanvasRenderingContext2D,
  messages: string[],
  page: number,
) {
  const gap = 44;
  const available = 1010 - gap * (messages.length - 1);
  let size = messages.length === 2 ? 78 : 64;
  let blocks;
  do {
    c.font = "600 " + size + "px " + serif;
    blocks = messages.map((text) => {
      const rows = lines(c, text.trim().replace(/\s+/g, " "), 780);
      return { rows, height: rows.length * size * 1.14 + 64 };
    });
    if (blocks.reduce((sum, b) => sum + b.height, 0) <= available) break;
    size -= 2;
  } while (size > 12);
  const extra =
    (available - blocks.reduce((sum, b) => sum + b.height, 0)) / blocks.length;
  let top = 433;
  blocks.forEach(({ rows, height }, i) => {
    const h = height + extra;
    const side = i % 2 === 0 ? -1 : 1;
    c.save();
    c.translate(540 + side * 16, top + h / 2);
    c.rotate(side * 0.026);
    c.shadowColor = "#11092555";
    c.shadowBlur = 15;
    c.shadowOffsetY = 12;
    c.fillStyle = papers[(page + i) % papers.length];
    c.fillRect(-443, -h / 2, 886, h);
    c.shadowColor = "transparent";
    c.strokeStyle = "#9b656744";
    c.lineWidth = 2;
    c.strokeRect(-428, 15 - h / 2, 856, h - 30);
    c.save();
    c.translate(side * 225, -h / 2);
    c.rotate(side * 0.064);
    c.fillStyle = i % 2 ? "#b4a6d9" : "#eb9ca9";
    c.fillRect(-98, -20, 196, 44);
    c.fillStyle = "#fff4d4";
    for (let x = -84; x <= 84; x += 24) {
      c.beginPath();
      c.arc(x, 2, 3.5, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.fillStyle = "#2b203f";
    rows.forEach((row, j) =>
      c.fillText(row, 0, (j - (rows.length - 1) / 2) * size * 1.14 + 4, 780),
    );
    c.restore();
    top += h + gap;
  });
}

export type StorySlide = { file: File; messages: string[] };

export async function renderCollection(
  messages: string[],
  signal: AbortSignal,
  progress: (done: number, total: number) => void,
) {
  if (messages.length < 2) throw Error("A collection needs two wishes.");
  const pages = groupWishes(messages);
  progress(0, pages.length);
  const [jar] = await Promise.all([
    photo("/wish-jar.svg"),
    document.fonts.load("600 60px " + serif),
    document.fonts.load("600 32px " + sans),
    document.fonts.load("100px " + script),
  ]);
  const slides: StorySlide[] = [];
  // Reuse one bitmap even for a full jar. Retain only compressed files.
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const c = canvas.getContext("2d")!;
  const star = new Path2D("M0 -19Q1 -2 14 0Q1 2 0 19Q-1 2 -14 0Q-1 -2 0 -19");
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const [index, page] of pages.entries()) {
    if (signal.aborted) return [];
    c.fillStyle = "#241b40";
    c.fillRect(0, 0, 1080, 1920);
    c.fillStyle = "#f7d69a";
    for (const [x, y, scale] of [
      [105, 291, 1.45],
      [171, 198, 0.55],
      [929, 214, 0.84],
      [983, 340, 1.23],
      [43, 811, 0.75],
      [1032, 1162, 0.85],
      [195, 1498, 0.86],
      [865, 1517, 1.12],
      [925, 1590, 0.5],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      c.fill(star);
      c.restore();
    }
    c.font = "108px " + script;
    c.fillText("Wishes for 2027", 540, 255, 765);
    c.fillStyle = "#f5eaf5";
    c.font = "600 28px " + sans;
    c.letterSpacing = "5px";
    c.fillText(
      "FROM MY FRIENDS" +
        (pages.length > 1
          ? "   ·   " + (index + 1) + " / " + pages.length
          : ""),
      540,
      354,
    );
    c.letterSpacing = "0px";
    stationery(c, page, index);
    c.drawImage(jar, 445, 1410, 190, 193);
    for (const [x, y, r, color] of [
      [515, 1562, -0.24, "#ed9bac"],
      [564, 1562, 0.22, "#f9d495"],
      [540, 1533, -0.15, "#cfb4ec"],
    ] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      c.fillStyle = color;
      c.strokeStyle = "#79506a";
      c.fillRect(-24, -15, 48, 30);
      c.strokeRect(-24, -15, 48, 30);
      c.stroke(new Path2D("M-24 -15L0 3L24 -15"));
      c.restore();
    }
    c.fillStyle = "#f7d69a";
    c.font = "600 30px " + sans;
    c.letterSpacing = "4px";
    c.fillText("HELLO 2027", 540, 1631);
    c.letterSpacing = "0px";
    c.fillStyle = "#ede1f0";
    c.font = "27px " + sans;
    c.fillText(publicSite?.host ?? "hellonewyear.pages.dev", 540, 1674);
    const file = new File(
      [await png(canvas)],
      "Hello-2027-Wishes-" + String(index + 1).padStart(2, "0") + ".png",
      { type: "image/png" },
    );
    if (signal.aborted) return [];
    slides.push({ file, messages: page });
    progress(index + 1, pages.length);
  }
  return slides;
}
