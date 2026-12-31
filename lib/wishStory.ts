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
  let size = messages.length === 1 ? 94 : messages.length === 2 ? 78 : 64;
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

const handwriting = '"Caveat Variable", ' + serif;
const scraps = [
  "#fff3ca",
  "#f8ccda",
  "#d1e7df",
  "#e4d8fa",
  "#ffe0bd",
  "#cee1fa",
  "#fff9e9",
];

// Arrange similar amounts of writing on each row, in the original order.
// The variation is deterministic so reopening the preview keeps the layout.
function collage(c: CanvasRenderingContext2D, messages: string[]) {
  const rows = Math.min(
    Math.ceil(messages.length / 2),
    Math.round(Math.sqrt(messages.length * 1.65)),
  );
  const step = 1280 / rows;
  for (let row = 0; row < rows; row++) {
    const first = Math.round((row * messages.length) / rows);
    const group = messages.slice(
      first,
      Math.round(((row + 1) * messages.length) / rows),
    );
    const weights = group.map((text) => Math.min(1.2, 0.8 + text.length / 155));
    const total = weights.reduce((a, b) => a + b, 0);
    let left = 42;
    group.forEach((message, col) => {
      const i = first + col;
      const span = (996 * weights[col]) / total;
      const unit = Math.min(span, step);
      const angle =
        (Math.sin(i * 2.36 + row * 0.85) * 0.105 * unit) / Math.max(span, step);
      c.save();
      c.translate(
        left + span / 2,
        275 + step * (row + 0.5) + Math.sin(i * 4.76) * unit * 0.017,
      );
      left += span;
      c.rotate(angle);
      const w = span + unit * 0.023,
        h = step + unit * 0.023;
      const color = (col * 3 + row * 5 + (row % 3)) % scraps.length;
      c.shadowColor = "#29163254";
      c.shadowOffsetY = unit * 0.033;
      c.shadowBlur = unit * 0.06;
      c.fillStyle = scraps[color];
      c.fillRect(-w / 2, -h / 2, w, h);
      c.shadowColor = "transparent";
      if (i % 3 === 1) {
        // A small turned corner.
        c.fillStyle = "#4f284124";
        c.beginPath();
        c.moveTo(w / 2, h / 2 - unit * 0.15);
        c.lineTo(w / 2 - unit * 0.15, h / 2);
        c.lineTo(w / 2 - unit * 0.15, h / 2 - unit * 0.15);
        c.fill();
      } else if (i % 3 === 0 || i % 5 === 0) {
        c.save();
        c.translate((i % 2 ? 1 : -1) * w * 0.17, -h / 2 + unit * 0.046);
        c.rotate(i % 2 ? 0.12 : -0.13);
        c.fillStyle = ["#cd7287cb", "#8d7dbecc", "#cf9c48cc"][(i + row) % 3];
        c.fillRect(-unit * 0.17, -unit * 0.035, unit * 0.34, unit * 0.07);
        c.fillStyle = "#fff7e1";
        for (let j = -3; j <= 3; j++) {
          c.beginPath();
          c.arc(j * unit * 0.044, 0, unit * 0.009, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
      // Leave unprinted edges for the tilt, overlap and tape.
      const width = span - unit * 0.23;
      const height = step - unit * 0.28;
      const text = message.trim().replace(/\s+/g, " ");
      let low = 1,
        high = Math.floor(Math.min(76, unit * 0.295)),
        size = 1;
      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        c.font = "600 " + mid + "px " + handwriting;
        if (lines(c, text, width).length * mid * 1.08 <= height) {
          size = mid;
          low = mid + 1;
        } else high = mid - 1;
      }
      c.font = "600 " + size + "px " + handwriting;
      c.fillStyle = "#2b203f";
      const wrapped = lines(c, text, width);
      wrapped.forEach((line, j) =>
        c.fillText(
          line,
          0,
          (j - (wrapped.length - 1) / 2) * size * 1.08,
          width,
        ),
      );
      c.restore();
    });
  }
}

export type StorySlide = { file: File; messages: string[] };

export async function renderCollection(
  messages: string[],
  signal: AbortSignal,
  progress: (done: number, total: number) => void,
  split = false,
) {
  if (!messages.length) throw Error("Choose a wish to share.");
  const single = messages.length === 1;
  const pages = split ? groupWishes(messages) : [messages];
  const useCollage = !split && messages.length >= 4;
  progress(0, pages.length);
  const [jar] = await Promise.all([
    photo("/wish-jar.svg"),
    document.fonts.load("600 60px " + serif),
    document.fonts.load("600 32px " + sans),
    document.fonts.load("100px " + script),
    useCollage &&
      document.fonts.load("600 32px " + handwriting, messages.join(" ")),
  ]);
  const slides: StorySlide[] = [];
  // Reuse one bitmap even for a full jar. Retain only compressed files.
  const canvas = document.createElement("canvas");
  // Dense collages can be zoomed after download. Multi-slide exports
  // keep the original, smaller canvas to limit memory on phones.
  const density = useCollage && messages.length >= 24 ? 2 : 1;
  canvas.width = 1080 * density;
  canvas.height = 1920 * density;
  const c = canvas.getContext("2d")!;
  c.scale(density, density);
  const star = new Path2D("M0 -19Q1 -2 14 0Q1 2 0 19Q-1 2 -14 0Q-1 -2 0 -19");
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const [index, page] of pages.entries()) {
    if (signal.aborted) return [];
    c.fillStyle = "#241b40";
    c.fillRect(0, 0, 1080, 1920);
    c.fillStyle = "#f7d69a";
    for (const [x, y, scale] of useCollage
      ? [
          [195, 196, 0.95],
          [241, 157, 0.46],
          [880, 178, 0.88],
          [913, 219, 0.42],
          [313, 1644, 0.64],
          [758, 1644, 0.64],
        ]
      : [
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
    if (useCollage) {
      c.font = "80px " + script;
      c.fillText("Wishes for 2027", 540, 192, 560);
      collage(c, page);
    } else {
      c.font = "108px " + script;
      c.fillText(single ? "A wish for 2027" : "Wishes for 2027", 540, 255, 765);
      c.fillStyle = "#f5eaf5";
      c.font = "600 28px " + sans;
      c.letterSpacing = "5px";
      c.fillText(
        "FROM MY WISH JAR" +
          (pages.length > 1
            ? "   ·   " + (index + 1) + " / " + pages.length
            : ""),
        540,
        354,
      );
      c.letterSpacing = "0px";
      stationery(c, page, index);
    }
    c.save();
    if (useCollage) {
      c.translate(540, 1630);
      c.scale(0.56, 0.56);
      c.translate(-540, -1505);
    }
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
    c.restore();
    c.fillStyle = "#f7d69a";
    c.font = "600 30px " + sans;
    c.letterSpacing = "4px";
    c.fillText("HELLO 2027", 540, useCollage ? 1713 : 1631);
    c.letterSpacing = "0px";
    c.fillStyle = "#ede1f0";
    c.font = "27px " + sans;
    c.fillText(
      publicSite?.host ?? "hellonewyear.pages.dev",
      540,
      useCollage ? 1755 : 1674,
    );
    const file = new File(
      [await png(canvas)],
      single
        ? "Hello-2027-Wish.png"
        : pages.length === 1
          ? "Hello-2027-Wishes.png"
          : "Hello-2027-Wishes-" + String(index + 1).padStart(2, "0") + ".png",
      { type: "image/png" },
    );
    if (signal.aborted) return [];
    slides.push({ file, messages: page });
    progress(index + 1, pages.length);
  }
  return slides;
}
