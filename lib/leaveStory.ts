import { cover, lines, sans, serif } from "./export";

export const script = '"Pinyon Script", cursive';
const plum = "#37203e",
  berry = "#a23e60";
type Panel = { rows: string[]; height: number };
type Page = { size: number; items: Panel[]; height: number };

// Keep each thought together, with space for the Story interface above and below.
export function storyPages(c: CanvasRenderingContext2D, items: string[]) {
  const pages: Page[] = [];
  const limit = 952;
  for (let size = 54; size >= 38; size -= 2) {
    c.font = "500 " + size + "px " + sans;
    pages.length = 0;
    let page: Page = { size, items: [], height: 0 };
    for (const text of items) {
      const rows = lines(c, text, 705);
      const height = rows.length * size * 1.23 + 36;
      if (page.height + height > limit && page.items.length) {
        pages.push(page);
        page = { size, items: [], height: 0 };
      }
      page.items.push({ rows, height });
      page.height += height;
    }
    pages.push(page);
    if (pages.length === 1) break;
  }
  return pages;
}

export function drawStory(
  c: CanvasRenderingContext2D,
  page: Page,
  sky: HTMLImageElement | null,
) {
  const { size, items, height } = page;
  const h = Math.max(900, height + 454);
  const top = (1920 - h) / 2;
  c.save();
  c.fillStyle = "#342049";
  c.fillRect(0, 0, 1080, 1920);
  if (sky) cover(c, sky, 0, 0, 1080, 1920);
  const dusk = c.createLinearGradient(0, 0, 0, 1920);
  dusk.addColorStop(0, "#ac79fb38");
  dusk.addColorStop(1, "#ff9bab77");
  c.fillStyle = dusk;
  c.fillRect(0, 0, 1080, 1920);
  c.lineJoin = "round";
  c.lineCap = "round";
  function sparkle(x: number, y: number, r: number, color: string) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.fillStyle = color;
    c.fill(
      new Path2D(
        "M0 -1.4 Q.12 -.08 1 0 Q.12 .1 0 1.4 Q-.1 .1 -1 0 Q-.1 -.08 0 -1.4",
      ),
    );
    c.restore();
  }
  for (const [x, y, r] of [
    [94, 177, 23],
    [159, 117, 9],
    [915, 153, 15],
    [985, 1780, 23],
    [901, 1800, 11],
    [83, 1742, 15],
    [46, 634, 11],
    [1040, 923, 15],
  ])
    sparkle(x, y, r, "#ffe8b0");
  function paper(bg: string, angle: number) {
    c.save();
    c.translate(540, 960);
    c.rotate(angle);
    c.fillStyle = bg;
    c.shadowColor = "#260f3660";
    c.shadowBlur = 34;
    c.shadowOffsetY = 18;
    c.beginPath();
    c.roundRect(-458, -h / 2, 916, h, 14);
    c.fill();
    c.restore();
  }
  paper("#ecaac3", -0.038);
  paper("#fffbf0", 0);
  // Striped washi tape and a hand-drawn sticker on the stationery.
  c.save();
  c.translate(540, top);
  c.rotate(-0.063);
  c.fillStyle = "#e6b7e8ee";
  c.fillRect(-150, -34, 300, 68);
  c.strokeStyle = "#fff5fc99";
  c.lineWidth = 8;
  for (let x = -145; x <= 110; x += 26) {
    c.beginPath();
    c.moveTo(x, 30);
    c.lineTo(x + 29, -30);
    c.stroke();
  }
  c.restore();
  c.save();
  c.translate(940, top + 57);
  c.rotate(0.24);
  c.lineWidth = 18;
  c.strokeStyle = "#fff";
  c.fillStyle = "#ee7897";
  const heart = new Path2D(
    "M0 60 C-130 -14 -40 -97 0 -39 C42 -105 140 -19 0 60Z",
  );
  c.shadowColor = "#401c4535";
  c.shadowBlur = 8;
  c.shadowOffsetY = 6;
  c.stroke(heart);
  c.shadowColor = "transparent";
  c.fill(heart);
  c.restore();
  sparkle(161, top + 105, 22, "#df914a");
  sparkle(207, top + 81, 10, berry);
  c.textAlign = "center";
  c.fillStyle = plum;
  c.font = "600 78px " + serif;
  c.fillText("Things I’m not carrying", 540, top + 199, 814);
  c.fillStyle = berry;
  c.font = "108px " + script;
  c.fillText("into 2027", 540, top + 314);
  let y = top + 380 + (h - 454 - height) / 2;
  c.font = "500 " + size + "px " + sans;
  c.textAlign = "left";
  for (const item of items) {
    c.strokeStyle = "#e8d4c9";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(145, y);
    c.lineTo(935, y);
    c.stroke();
    c.save();
    c.translate(177, y + 18 + size * 0.63);
    c.strokeStyle = "#d98494";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 19, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = berry;
    c.lineWidth = 6;
    c.stroke(new Path2D("M-11 -1 L-1 10 Q12 -13 29 -24"));
    c.restore();
    c.fillStyle = plum;
    item.rows.forEach((row, i) =>
      c.fillText(row, 227, y + 18 + size * (0.96 + 1.23 * i), 705),
    );
    y += item.height;
  }
  c.strokeStyle = "#e8d4c9";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(145, y);
  c.lineTo(935, y);
  c.stroke();
  sparkle(912, top + h - 39, 24, "#e5984d");
  sparkle(962, top + h - 82, 12, berry);
  c.restore();
}
