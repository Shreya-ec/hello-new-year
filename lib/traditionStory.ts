import { decorations, tileUrl, type Story } from "./traditionArt";
import { siteUrl } from "./site";
import { lines, photo, png, sans, serif, surface } from "./export";

// Match the card's balanced line wrapping while keeping the same line count.
function balanced(c: CanvasRenderingContext2D, text: string) {
  let rows = lines(c, text, 918);
  for (let width = 902; width > 460; width -= 16) {
    const next = lines(c, text, width);
    if (next.length > rows.length) break;
    rows = next;
  }
  return rows;
}

export async function traditionFile(t: Story) {
  const ids = new Set(decorations(t.motif, false).map((part) => part.id));
  const images = new Map<number, HTMLImageElement>();
  await Promise.all([
    ...Array.from(ids, async (id) => images.set(id, await photo(tileUrl(id)))),
    document.fonts.load("650 38px " + serif),
    ...[500, 700, 750].map((weight) =>
      document.fonts.load(weight + " 52px " + sans),
    ),
  ]);
  const c = surface(1080, 1920, t.paper);
  c.textAlign = "center";
  c.textBaseline = "middle";
  // The source divides into 313.5px tiles. Keep the half-pixel offsets
  // from the original sheet when sampling the lossless 314px crops.
  const tile = 1254 / 4;
  for (const bottom of [false, true]) {
    for (const { id, x, y, w, rotation, number } of decorations(
      t.motif,
      bottom,
    )) {
      const size = w * 10.8;
      c.save();
      c.translate(x * 10.8, (bottom ? 1490 : 0) + y * 4.3);
      c.rotate((rotation * Math.PI) / 180);
      c.drawImage(
        images.get(id)!,
        ((id % 4) * tile) % 1,
        (Math.floor(id / 4) * tile) % 1,
        tile,
        tile,
        -size / 2,
        -size / 2,
        size,
        size,
      );
      if (number) {
        c.rotate(-Math.PI / 15);
        c.fillStyle = "#8c1010";
        c.font = "700 58px " + sans;
        c.fillText(String(number), 0, 0);
      }
      c.restore();
    }
  }

  c.fillStyle = t.ink;
  const blocks = [
    {
      text: t.country.toUpperCase(),
      font: "700 41px ",
      spacing: 6,
      step: 54,
      gap: 0,
    },
    { text: t.title, font: "750 110px ", spacing: -5.5, step: 112, gap: 41 },
    { text: t.story, font: "500 51px ", spacing: -0.6, step: 73, gap: 41 },
    { text: t.invite, font: "700 51px ", spacing: -0.6, step: 73, gap: 32 },
  ].map(({ text, font, spacing, step, gap }) => {
    c.font = font + sans;
    c.letterSpacing = spacing + "px";
    return { font: c.font, spacing, step, gap, rows: balanced(c, text) };
  });
  const height = blocks.reduce(
    (sum, b) => sum + b.gap + b.step * b.rows.length,
    0,
  );
  let y = (1920 - height) / 2;
  for (const block of blocks) {
    c.font = block.font;
    c.letterSpacing = block.spacing + "px";
    y += block.gap;
    for (const row of block.rows) {
      const mid = y + block.step / 2;
      if (block === blocks[0]) {
        const offset = c.measureText(row).width / 2 + 30;
        c.globalAlpha = 0.7;
        c.fillRect(540 - offset - 76, mid - 2, 76, 3);
        c.fillRect(540 + offset, mid - 2, 76, 3);
        c.globalAlpha = 1;
      }
      c.fillText(row, 540, mid);
      y += block.step;
    }
  }

  // Sign the open space above the lower illustrations, clear of Story controls.
  c.globalAlpha = 0.8;
  c.font = "650 38px " + serif;
  c.letterSpacing = "1.5px";
  c.fillText("HELLO 2027", 540, 1380);
  c.globalAlpha = 0.73;
  c.font = "500 30px " + sans;
  c.letterSpacing = "0px";
  c.fillText(siteUrl.host, 540, 1431, 918);

  const blob = await png(c.canvas);
  c.canvas.width = 0;
  return new File([blob], "Hello-2027-" + t.country + ".png", {
    type: "image/png",
  });
}
