import { lines, sans, serif } from "./export";
import { designs, signature } from "./greetingThemes";
import { drawPaper } from "./stationery";

export const devanagari = '"Noto Serif Devanagari Variable"';
const script = '"Pinyon Script", cursive',
  space = '"Space Grotesk Variable",sans-serif';
const book = "600 @px " + serif,
  slant = "italic 600 @px " + serif,
  flourish = "400 @px " + script,
  modern = "500 @px " + sans,
  block = "900 @px " + sans,
  geometric = "700 @px " + space,
  clean = "400 @px " + space,
  mono = '600 @px "Courier New",monospace',
  classic = "400 @px Georgia,serif";
const face = (style: string, size: number) => style.replace("@", String(size));
export const greetingFonts = [
  book,
  slant,
  flourish,
  modern,
  block,
  geometric,
  clean,
].map((f) => face(f, 64));
type Align = "left" | "right" | "center";
type Style = "plain" | "numbered" | "ribbons" | "ruled" | "stars" | "ticket";
type Greeting = {
  theme: number;
  paper: number;
  font: number;
  decor: string;
  body: string;
  recipient?: string;
  foot: string;
  hindi?: boolean;
};
type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  type: string;
  align?: Align;
  style?: Style;
  leading?: number;
};
type Paint = string | CanvasGradient;

// All measurements are in the same 1200 by 1500 space as the exported PNG.
export function drawGreeting(
  c: CanvasRenderingContext2D,
  { theme, paper, font, decor, body, recipient, foot, hindi }: Greeting,
) {
  const { base, ink, accent, dark, name } = designs[theme];
  const traditional = hindi || name === "Lotus & Gold" || name === "Marigold";
  const paired = font === 0;
  const copyFace = ["", modern, classic, book][font];
  const titleFace = ["", geometric, "bold @px Georgia,serif", slant][font];
  const art = paper === signature;
  c.save();
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  if (name === "Midnight") {
    const shade = c.createLinearGradient(0, 1090, 0, 1500);
    shade.addColorStop(0, "#130f2c00");
    shade.addColorStop(1, "#130f2c99");
    c.fillStyle = shade;
    c.fillRect(0, 1090, 1200, 410);
  }
  if (paper < 6) drawPaper(c, paper, ink, accent, !!dark);

  function rule(
    x: number,
    y: number,
    x2: number,
    y2: number,
    colour = accent,
    weight = 2,
  ) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.strokeStyle = colour;
    c.lineWidth = weight;
    c.stroke();
  }
  function rotate(x: number, y: number, angle: number, paint: () => void) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    paint();
    c.restore();
  }
  function text(
    value: string,
    x: number,
    y: number,
    maxWidth: number,
    size: number,
    style: string,
    colour: Paint = ink,
    align: Align = "center",
  ) {
    if (!value) return;
    c.font = face(style, size);
    if (!style.includes(devanagari) && /\p{Script=Devanagari}/u.test(value)) {
      c.font = face(style, size).replace("px ", "px " + devanagari + ", ");
    }
    c.fillStyle = colour;
    c.textAlign = align;
    const m = c.measureText(value);
    c.fillText(
      value,
      x,
      y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      maxWidth,
    );
  }
  function mark(x: number, y: number, size = 52) {
    text(decor, x, y, size * 2.3, size, classic, accent);
  }
  function sign(
    x: number,
    y: number,
    width: number,
    align: Align = "center",
    style = modern,
  ) {
    const branded = foot === "HELLO 2027";
    if (branded) {
      text("H E L L O   2 0 2 7", x, y, width, 30, geometric, accent, align);
      return;
    }
    const signSize = style === flourish ? 64 : traditional ? 54 : 41;
    c.font = face(style, signSize);
    if (c.measureText(foot).width > width * 1.3) {
      const split = foot.indexOf(", ") + 1;
      text(foot.slice(0, split), x, y - 22, width, 32, modern, accent, align);
      text(foot.slice(split).trim(), x, y + 22, width, 42, book, ink, align);
    } else text(foot, x, y, width, signSize, style, accent, align);
  }
  function arc(
    value: string,
    cx: number,
    cy: number,
    r: number,
    spread: number,
    size: number,
    style: string,
  ) {
    c.font = face(style, size);
    const glyphs = Array.from(value);
    const widths = glyphs.map((ch) => c.measureText(ch).width);
    const gap =
      (spread * r - widths.reduce((a, b) => a + b, 0)) / (glyphs.length - 1);
    let angle = -spread / 2;
    glyphs.forEach((ch, i) => {
      const w = widths[i],
        a = angle + w / (2 * r);
      rotate(cx + r * Math.sin(a), cy - r * Math.cos(a), a, () =>
        text(ch, 0, 0, w + 2, size, style),
      );
      angle += (w + gap) / r;
    });
  }

  // Keep Hindi syllables intact and balance the last two lines of a centred wish.
  function blessingLines(value: string, width: number) {
    const rows: string[] = [];
    for (const word of value.split(/\s+/)) {
      const previous = rows.at(-1);
      const joined = previous + " " + word;
      if (previous && c.measureText(joined).width <= width)
        rows[rows.length - 1] = joined;
      else rows.push(word);
    }
    if (rows.length > 1) {
      const end = rows.length - 1;
      const words = rows[end - 1].split(" ");
      while (words.length > 1) {
        const next = words.pop() + " " + rows[end];
        const previous = words.join(" ");
        if (c.measureText(next).width > c.measureText(rows[end - 1]).width)
          break;
        rows[end - 1] = previous;
        rows[end] = next;
      }
    }
    return rows;
  }

  // Wrap at each layout's own width. A recipient is a separate salutation,
  // and only short, explicitly separated lines are treated as list items.
  function message({
    x,
    y,
    w,
    h,
    size,
    type,
    align = "center",
    style = "plain",
    leading = 1.24,
  }: Box) {
    const copy = hindi
      ? [500, 400, 600, 700][font] + " @px " + devanagari + ", " + sans
      : copyFace || type;
    const original = body.trim();
    const content =
      original.split("\n").length > 22
        ? original.replace(/\n+/g, "  ·  ")
        : original;
    const blocks = content.split(/\n\s*\n/);
    if (blocks[0] === "Wishing you lots of vitamin C for 2027") {
      blocks[0] = "Wishing you lots of\nvitamin C for 2027";
      c.font = face(copy, size);
      const widest = Math.max(
        ...blocks[0].split("\n").map((s) => c.measureText(s).width),
      );
      size = Math.min(size, Math.floor(((w - 2) * size) / widest));
    }
    const list = blocks[1]?.split("\n") ?? [];
    const hasList = list.length >= 3 && list.every((s) => s.length <= 42);
    const numbered = hasList && style === "numbered",
      ribbons = hasList && style === "ribbons";
    const inset = numbered
      ? 85
      : ribbons
        ? 72
        : style === "stars" && hasList
          ? 60
          : 0;
    const left = align === "left" ? x : align === "right" ? x + w : x + w / 2;
    const salutation = recipient?.trim();
    const recipientHeight = salutation ? Math.min(92, h * 0.17) : 0;
    const available = h - recipientHeight;
    function measure(px: number) {
      c.font = face(copy, px);
      const rows: { value: string; offset: number; item: number }[] = [];
      let height = 0;
      blocks.forEach((block, b) => {
        if (b) height += px * 0.52;
        for (const [i, line] of block.split("\n").entries()) {
          const inList = b === 1 && hasList;
          const parts = traditional
            ? blessingLines(line.trim(), w)
            : lines(c, line.trim(), w - (inList ? inset : 0));
          parts.forEach((value, j) => {
            const lh = px * (inList && ribbons ? 1.57 : leading);
            rows.push({
              value,
              offset: height + lh / 2,
              item: inList && j === 0 ? i : -1,
            });
            height += lh;
          });
        }
      });
      return { rows, height };
    }
    let fit = measure(size);
    while (fit.height > available && size > 10) {
      size -= 1;
      fit = measure(size);
    }
    const top = y + (available - fit.height) / 2;
    if (salutation)
      text(
        salutation + ",",
        left,
        top + recipientHeight * 0.36,
        w,
        Math.min(recipientHeight * 0.76, 66),
        paired && !hindi ? slant : copy,
        accent,
        align,
      );
    for (const { value, offset, item } of fit.rows) {
      const cy = top + recipientHeight + offset;
      const isItem = item >= 0;
      const lineWidth = isItem ? w - inset : w;
      const anchor = isItem && align === "left" ? left + inset : left;
      if (style === "ruled" || (isItem && numbered)) {
        rule(x, cy + size * 0.67, x + w, cy + size * 0.67, accent + "55", 2);
      }
      if (isItem && numbered)
        text(
          String(item + 1).padStart(2, "0"),
          x,
          cy,
          65,
          size * 0.58,
          geometric,
          accent,
          "left",
        );
      if (isItem && style === "stars")
        text("✦", x + 17, cy, 42, size * 0.6, classic, accent);
      if (isItem && ribbons) {
        c.font = face(copy, size);
        const width = Math.min(c.measureText(value).width + 65, w);
        const fill = item % 2 ? "#ffa9cc" : "#ffedb5";
        rotate(
          left + (item % 2 ? 28 : -28),
          cy,
          item % 2 ? 0.028 : -0.028,
          () => {
            c.fillStyle = fill;
            c.fillRect(-width / 2, -size * 0.63, width, size * 1.26);
            text(value, 0, 0, lineWidth, size, copy, base);
          },
        );
      } else {
        text(
          value,
          anchor,
          cy,
          lineWidth,
          size,
          copy,
          style === "ticket" && isItem ? accent : ink,
          align,
        );
      }
    }
  }
  if (traditional) {
    const garland = name === "Marigold";
    const heading = hindi ? "शुभ नववर्ष" : "Happy New Year";
    const display = hindi
      ? [600, 400, 700, 800][font] + " @px " + devanagari
      : titleFace || (garland ? book : slant);
    text(heading, 600, garland ? 425 : 390, 870, hindi ? 118 : 124, display);
    const dateY = garland ? 555 : 520;
    text("2027", 600, dateY, 340, 108, book, accent);
    for (const side of [-1, 1]) {
      rule(600 + side * 155, dateY, 600 + side * 315, dateY);
    }
    message({
      x: 158,
      y: dateY + 85,
      w: 884,
      h: 1150 - dateY,
      type: book,
      size: hindi ? 71 : 77,
      leading: hindi ? 1.52 : 1.25,
    });
    mark(600, 1278, 42);
    sign(
      600,
      1360,
      814,
      "center",
      hindi ? "500 @px " + devanagari + ", " + sans : slant,
    );
    c.restore();
    return;
  }
  switch (name) {
    case "Midnight": {
      // A dial struck at twelve, with the year sitting inside the hour marks.
      for (let i = -12; i <= 12; i++) {
        const a = (i * Math.PI) / 30;
        const r = i % 5 === 0 ? 341 : 364;
        rule(
          600 + 380 * Math.sin(a),
          524 - 380 * Math.cos(a),
          600 + r * Math.sin(a),
          524 - r * Math.cos(a),
          accent,
          i % 5 === 0 ? 4 : 2,
        );
      }
      mark(600, 225, 47);
      text("2027", 600, 358, 620, 240, book, accent);
      text(
        "H A P P Y   N E W   Y E A R !",
        600,
        510,
        825,
        43,
        titleFace || geometric,
      );
      message({
        x: 178,
        y: 580,
        w: 844,
        h: 592,
        type: book,
        size: 74,
        leading: 1.15,
      });
      rule(450, 1210, 750, 1210);
      sign(600, 1326, 574);
      break;
    }
    case "Blush": {
      // Handwritten note with an off-centre closing.
      rotate(141, 183, -0.075, () => {
        text("Happy", 0, 0, 550, 161, titleFace || flourish, accent, "left");
        text(
          "New Year!",
          85,
          154,
          730,
          148,
          titleFace || flourish,
          ink,
          "left",
        );
      });
      mark(955, 417, 65);
      message({
        x: 163,
        y: 488,
        w: 860,
        h: 645,
        type: slant,
        size: 78,
        align: "left",
      });
      rule(728, 1191, 1040, 1191);
      sign(996, 1325, 628, "right", flourish);
      break;
    }
    case "Lavender": {
      // A perforated ticket with a vertical date stub.
      text("HAPPY", 122, 204, 607, 137, titleFace || geometric, ink, "left");
      text(
        "NEW YEAR!",
        122,
        336,
        965,
        145,
        titleFace || geometric,
        ink,
        "left",
      );
      c.setLineDash([15, 14]);
      rule(64, 448, 1136, 448);
      rule(64, 1185, 1136, 1185);
      rule(876, 448, 876, 1185);
      c.setLineDash([]);
      rotate(1005, 809, Math.PI / 2, () =>
        text("2027", 0, 0, 624, 186, geometric, accent),
      );
      message({
        x: 125,
        y: 492,
        w: 691,
        h: 647,
        type: mono,
        size: 60,
        align: "left",
        style: "ticket",
      });
      mark(979, 1301);
      sign(595, 1327, 580, "center", mono);
      break;
    }
    case "Ivory": {
      // Magazine masthead and a numbered contents column for list wishes.
      text("Happy", 132, 188, 650, 162, titleFace || slant, accent, "left");
      text(
        "New Year!",
        120,
        347,
        decor ? 780 : 932,
        188,
        titleFace || book,
        ink,
        "left",
      );
      rule(125, 486, 1075, 486);
      mark(992, 377, 59);
      message({
        x: 133,
        y: 543,
        w: 934,
        h: 655,
        type: paper === 2 ? mono : modern,
        size: 64,
        align: "left",
        style: "numbered",
        leading: 1.38,
      });
      sign(1053, 1325, 675, "right", slant);
      break;
    }
    case "Berry Pop": {
      rotate(600, 299, -0.078, () => {
        for (const [heading, y, width] of [
          ["HAPPY", -98, 548],
          ["NEW YEAR!", 58, 874],
        ] as const) {
          text(heading, 9, y + 12, width, 184, titleFace || block, "#ed1b45");
          text(heading, 0, y, width, 184, titleFace || block, ink);
        }
      });
      message({
        x: 207,
        y: 502,
        w: 786,
        h: 681,
        type: geometric,
        size: 64,
        style: "ribbons",
      });
      mark(600, 1245, 44);
      sign(600, 1342, 545);
      break;
    }
    case "Moss & Gold": {
      c.strokeStyle = accent + "99";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(600, 733, 495, 568, 0, 0, 2 * Math.PI);
      c.stroke();
      arc("HAPPY NEW YEAR!", 600, 688, 431, 2.14, 72, titleFace || book);
      mark(600, 430, 56);
      message({
        x: 229,
        y: 495,
        w: 742,
        h: 610,
        type: slant,
        size: 76,
        leading: 1.14,
      });
      text("2  0  2  7", 600, 1182, 353, 50, book, accent);
      sign(600, 1360, 431, "center", slant);
      break;
    }
    case "Satin Bow": {
      text("2 0 2 7", 600, 209, 325, 54, geometric, accent);
      message({
        x: 202,
        y: 314,
        w: 796,
        h: 634,
        type: book,
        size: 70,
        style: "ruled",
        leading: 1.44,
      });
      text(
        "Happy New Year!",
        600,
        1104,
        849,
        122,
        titleFace || flourish,
        accent,
      );
      mark(600, 1230, 40);
      sign(art ? 442 : 600, 1325, art ? 512 : 526, "center", slant);
      break;
    }
    case "Ice Chrome": {
      const metal = c.createLinearGradient(0, 325, 0, 543);
      [
        "#1a356e",
        "#587fc2",
        "#e4f9ff",
        "#25427d",
        "#101e51",
        "#6f97d0",
      ].forEach((col, i) => metal.addColorStop(i / 5, col));
      text(
        "HAPPY NEW YEAR!",
        967,
        223,
        612,
        58,
        titleFace || geometric,
        ink,
        "right",
      );
      text("2027", 1042, 440, 884, 325, geometric, metal, "right");
      rule(155, 613, 1043, 613, ink, 5);
      message({
        x: 174,
        y: 663,
        w: 861,
        h: 522,
        type: clean,
        size: 62,
        align: "right",
        leading: 1.15,
      });
      mark(215, 1304, 60);
      sign(535, 1346, 526, "center", geometric);
      break;
    }
    case "Air Mail": {
      text("P O S T   C A R D", 124, 174, 610, 52, geometric, accent, "left");
      rule(122, 275, 1078, 275);
      rule(739, 326, 739, 1184);
      message({
        x: 121,
        y: 322,
        w: 580,
        h: 866,
        type: mono,
        size: 57,
        align: "left",
        leading: 1.23,
      });
      ["Happy", "New", "Year!"].forEach((word, i) => {
        text(word, 904, 520 + i * 157, 260, 113, titleFace || slant, ink);
        rule(792, 602 + i * 157, 1036, 602 + i * 157, accent + "95");
      });
      mark(914, 1041, 57);
      sign(1060, 1312, 696, "right", flourish);
      break;
    }
    case "Pixie Dust": {
      text("2   0   2   7", 600, 171, 465, 42, geometric, accent);
      mark(600, 280, 72);
      message({
        x: 198,
        y: 373,
        w: 804,
        h: 498,
        type: book,
        size: 77,
        leading: 1.15,
      });
      rotate(600, 1061, -0.11, () => {
        text("Happy", -114, -81, 583, 135, titleFace || flourish, ink);
        text("New Year!", 66, 86, 764, 158, titleFace || flourish, accent);
      });
      sign(600, 1354, 506);
      break;
    }
    case "Disco": {
      rotate(612, 343, -0.093, () => {
        text("Happy New", -10, -106, 622, 128, titleFace || flourish, ink);
        for (const offset of [21, 11, 0]) {
          text(
            "YEAR!",
            offset,
            90 + offset,
            796,
            244,
            titleFace || block,
            offset === 21 ? "#8f57ed" : offset ? "#ff84c0" : ink,
          );
        }
      });
      message({
        x: 186,
        y: 618,
        w: 820,
        h: 537,
        type: clean,
        size: 63,
        align: "left",
        style: "stars",
        leading: 1.19,
      });
      rule(179, 1200, 1004, 1200);
      mark(221, 1305, 62);
      sign(580, 1315, 565, "center", geometric);
      break;
    }
    case "Sunburst": {
      mark(600, 224, 68);
      message({
        x: 215,
        y: 309,
        w: 770,
        h: 555,
        type: modern,
        size: 68,
        leading: 1.17,
      });
      arc("HAPPY NEW YEAR!", 600, 1455, 508, 1.7, 69, titleFace || block);
      text("2027", 595, 1157, 725, 216, block, "#ff9937");
      text("2027", 587, 1145, 725, 216, block, ink);
      sign(561, 1326, 529, "center", geometric);
      break;
    }
  }
  c.restore();
}
