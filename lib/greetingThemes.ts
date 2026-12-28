import { cover } from "./export";

// The first four indices are shared with existing cards and saved greetings.
// Append new styles so an older draft always reopens in its original colours.
export const designs = [
  {
    name: "Midnight",
    base: "#201733",
    ink: "#fff8e5",
    accent: "#efcf92",
    photo: "/muse147.webp",
    dark: true,
  },
  {
    name: "Blush",
    base: "#f7dfe1",
    ink: "#442b3a",
    accent: "#92485b",
    photo: "/muse148.webp",
  },
  {
    name: "Lavender",
    base: "#e6def6",
    ink: "#2a2248",
    accent: "#62508b",
    photo: "/muse149.webp",
  },
  {
    name: "Ivory",
    base: "#fff8e9",
    ink: "#312638",
    accent: "#85561d",
    photo: "/muse150.webp",
  },
  {
    name: "Berry Pop",
    base: "#541761",
    ink: "#fff0d8",
    accent: "#ffc9df",
    photo: "/muse151.webp",
    dark: true,
  },
  {
    name: "Moss & Gold",
    base: "#143e34",
    ink: "#fcf4d4",
    accent: "#f6d984",
    photo: "/muse152.webp",
    dark: true,
  },
  {
    name: "Satin Bow",
    base: "#fff6db",
    ink: "#771432",
    accent: "#a6193e",
    photo: "/muse153.webp",
  },
  {
    name: "Ice Chrome",
    base: "#d3ecff",
    ink: "#102762",
    accent: "#284690",
    photo: "/muse154.webp",
  },
  {
    name: "Air Mail",
    base: "#fff2d6",
    ink: "#153459",
    accent: "#a83231",
    photo: "/muse155.webp",
  },
  {
    name: "Pixie Dust",
    base: "#fce2f7",
    ink: "#421755",
    accent: "#77337c",
    photo: "/muse156.webp",
  },
  {
    name: "Disco",
    base: "#1d155b",
    ink: "#fffced",
    accent: "#ffcee6",
    photo: "/muse157.webp",
    dark: true,
  },
  {
    name: "Sunburst",
    base: "#fff0c0",
    ink: "#70261a",
    accent: "#a03319",
    photo: "/muse158.webp",
  },
  {
    name: "Lotus & Gold",
    base: "#fff7e4",
    ink: "#47253a",
    accent: "#935326",
    photo: "/muse150.webp",
  },
  {
    name: "Marigold",
    base: "#132f38",
    ink: "#fff5dd",
    accent: "#ffd180",
    photo: "/muse152.webp",
    dark: true,
  },
];
export const themes = designs.map((d) => d.name);
export const classicCount = 4;
export const signature = 7;

type Context = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const tau = 2 * Math.PI;
function circle(c: Context, x: number, y: number, r: number, colour: Paint) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = colour;
  c.fill();
}
function sparkle(c: Context, x: number, y: number, r: number, colour: Paint) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.fillStyle = colour;
  c.fill(
    new Path2D(
      "M0 -1.26 C.12 -.31 .19 -.12 1 0 C.19 .11 .12 .28 0 1.26 C-.1 .29 -.21 .12 -1 0 C-.21 -.12 -.1 -.32 0 -1.26",
    ),
  );
  c.restore();
}
function at(
  c: Context,
  x: number,
  y: number,
  angle: number,
  paint: () => void,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  paint();
  c.restore();
}
function berries(c: Context) {
  c.lineCap = "round";
  c.lineWidth = 8;
  c.strokeStyle = "#e5ed86";
  c.stroke(new Path2D("M-46 45 Q14 4 12 -84 Q22 -25 49 26"));
  c.fillStyle = "#b4cf5d";
  c.fill(new Path2D("M12 -75 Q-16 -125 -91 -74 Q-32 -36 12 -75"));
  for (const [x, y] of [
    [-52, 46],
    [46, 31],
  ]) {
    circle(c, x, y, 55, "#ff3643");
    circle(c, x + 8, y + 9, 46, "#e9183a");
    circle(c, x - 24, y - 17, 9, "#ffcfc9");
  }
}
function bow(c: Context) {
  c.fillStyle = "#b31b40";
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.fill(
      new Path2D("M0 0 C76 24 47 115 148 105 L122 80 L152 68 C60 74 111 9 0 0"),
    );
    c.fill(new Path2D("M0 0 C109 -110 177 -76 154 -5 C142 44 48 27 0 0"));
    c.fillStyle = "#e74963";
    c.fill(new Path2D("M12 0 Q142 -116 153 -18 Q135 -77 12 0"));
    c.fillStyle = "#800e31";
    c.fill(new Path2D("M35 3 C149 -39 155 27 105 17 Q63 15 35 3"));
    c.restore();
  }
  circle(c, 0, 0, 24, "#97122d");
  circle(c, -4, -4, 19, "#ca214b");
}
function sprig(c: Context) {
  c.strokeStyle = "#e9c477";
  c.lineWidth = 3;
  c.stroke(new Path2D("M0 0 Q135 98 331 -24"));
  for (let i = 0; i < 8; i++) {
    const t = i / 8;
    at(c, 270 * t + 61 * t * t, 196 * t - 220 * t * t, 0.58 - 1.16 * t, () => {
      for (const side of [-1, 1]) {
        c.save();
        c.scale(1, side);
        c.fillStyle = i % 2 ? "#81a379" : "#528466";
        c.fill(new Path2D("M0 0 Q2 -57 53 -76 Q57 -17 0 0"));
        c.stroke(new Path2D("M0 0 L38 -52"));
        c.restore();
      }
    });
  }
  for (const x of [0, 58, 118]) {
    at(c, x, 5 + x * 0.32, x, () => {
      for (let j = 0; j < 5; j++) {
        c.rotate(tau / 5);
        circle(c, 0, 25, 22, "#fff9d8");
      }
      circle(c, 0, 0, 14, "#d5a649");
    });
  }
}
function stamp(c: Context) {
  c.fillStyle = "#d14635";
  c.fillRect(-82, -92, 164, 184);
  for (let i = -80; i <= 80; i += 16) {
    for (const sign of [-1, 1]) {
      circle(c, i, 92 * sign, 5, "#fff2d6");
      circle(c, 82 * sign, i, 5, "#fff2d6");
    }
  }
  c.fillStyle = "#fdd79a";
  c.fillRect(-65, -74, 130, 109);
  circle(c, 12, -31, 27, "#ee6636");
  c.fillStyle = "#214f78";
  c.fill(new Path2D("M-65 -4 L-20 -21 L12 3 L37 -9 L65 -30 V35 H-65 Z"));
  c.fillStyle = "#fff9e6";
  c.font = "bold 31px Georgia";
  c.textAlign = "center";
  c.fillText("2027", 0, 70);
  c.lineWidth = 4;
  c.strokeStyle = "#123856bc";
  for (const y of [8, 24, 40]) {
    c.beginPath();
    c.moveTo(-220, y);
    c.bezierCurveTo(-159, y - 41, -111, y + 32, -51, y);
    c.stroke();
  }
}
function mirrorBall(c: Context) {
  circle(c, 0, 0, 140, "#382773");
  c.strokeStyle = "#d4ddff";
  c.lineWidth = 3;
  c.stroke();
  for (let i = -7; i < 7; i++)
    for (let j = -7; j < 7; j++) {
      const a = (i * Math.PI) / 14,
        b = (j * Math.PI) / 14;
      c.beginPath();
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const y = b + (v * Math.PI) / 14;
        c.lineTo(
          139 * Math.sin(a + (u * Math.PI) / 14) * Math.cos(y),
          139 * Math.sin(y),
        );
      }
      c.closePath();
      c.fillStyle =
        (i + 2) ** 2 + (j + 3) ** 2 < 6
          ? "#fffbfa"
          : ["#afa7ff", "#7c77cc", "#d9efff", "#fcbddd", "#5954af"][
              Math.abs(i * 51 + j * 17 + i * j * 3) % 5
            ];
      c.fill();
      c.strokeStyle = "#322764";
      c.lineWidth = 2;
      c.stroke();
    }
  sparkle(c, -47, -55, 52, "white");
  sparkle(c, 100, 83, 34, "white");
}
function chrome(c: Context, x: number, y: number, r: number) {
  at(c, x, y, 0, () => {
    c.scale(r, r);
    const gradient = c.createLinearGradient(-0.47, -0.95, 0.42, 0.92);
    [
      "#254574",
      "#fff",
      "#86a3d1",
      "#efffff",
      "#243e75",
      "#bdd3f5",
      "#f9ffff",
      "#3d6094",
    ].forEach((col, i) => gradient.addColorStop(i / 7, col));
    sparkle(c, 0, 0, 1.04, "#243f75");
    sparkle(c, 0, 0, 1, gradient);
    sparkle(c, -0.04, -0.11, 0.33, "white");
  });
}
function frame(c: Context, x: number, r: number, colour: string, fill = false) {
  c.beginPath();
  c.roundRect(x, x, 1200 - 2 * x, 1500 - 2 * x, r);
  if (fill) {
    c.fillStyle = colour;
    c.fill();
  } else {
    c.strokeStyle = colour;
    c.stroke();
  }
}

// Lotus petals are drawn from the outside in, like a block print.
function lotus(c: Context) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.fillStyle = "#3f7162";
    c.fill(new Path2D("M0 0 Q58 -32 183 -8 Q100 34 0 0"));
    c.strokeStyle = "#c5a258";
    c.stroke(new Path2D("M0 0 L150 -6"));
    c.restore();
  }
  for (const i of [-2, 2, -1, 1, 0]) {
    at(c, 0, 0, i * 0.54, () => {
      c.fillStyle = ["#9a3555", "#ce6573", "#e89a84"][Math.abs(i)];
      c.strokeStyle = "#fff7e4";
      c.lineWidth = 4;
      const petal = new Path2D("M0 0 Q-67 -43 0 -130 Q67 -43 0 0");
      c.fill(petal);
      c.stroke(petal);
      c.strokeStyle = "#ffd18a";
      c.lineWidth = 2;
      c.stroke(new Path2D("M0 -22 L0 -102"));
    });
  }
  circle(c, 0, 0, 10, "#bd8838");
}

function marigold(c: Context) {
  for (const [radius, colour] of [
    [44, "#d96b28"],
    [33, "#ffac3c"],
    [22, "#ffd577"],
  ] as const) {
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12);
      circle(c, 0, radius * 0.74, radius * 0.32, colour);
    }
    c.rotate(tau / 24);
  }
  circle(c, 0, 0, 11, "#c9571a");
}

// Use the same artwork at export and swatch sizes. Keep the middle clear for
// variable-length wishes and leave room for the signature at the bottom.
export function drawTheme(
  c: Context,
  theme: number,
  art: boolean,
  image?: HTMLImageElement | null,
) {
  const { base, accent } = designs[theme];
  c.save();
  c.fillStyle = base;
  c.fillRect(0, 0, 1200, 1500);
  const tint = () => {
    if (!image) return;
    c.save();
    c.globalAlpha = theme === 0 ? 0.7 : 0.16;
    cover(c, image, 0, 0, 1200, 1500);
    c.restore();
  };
  c.lineWidth = 2;
  if (theme < classicCount) {
    tint();
    frame(c, 55, 0, accent);
    c.restore();
    return;
  }
  if (designs[theme].name === "Lotus & Gold") {
    tint();
    frame(c, 43, 0, "#c59a59");
    frame(c, 58, 120, "#c59a59");
    if (art) {
      at(c, 600, 258, 0, () => lotus(c));
      for (const side of [-1, 1]) {
        at(c, 600, 252, 0, () => {
          c.scale(side, 1);
          c.strokeStyle = "#b88946";
          c.stroke(new Path2D("M205 0 H390"));
          for (const x of [205, 390]) circle(c, x, 0, 5, "#b88946");
        });
      }
    }
  } else if (designs[theme].name === "Marigold") {
    tint();
    frame(c, 48, 10, "#daa85a");
    if (art) {
      c.strokeStyle = "#daa85a";
      c.lineWidth = 3;
      c.stroke(new Path2D("M48 75 Q600 401 1152 75"));
      for (let i = -5; i <= 5; i++) {
        const x = i * 94,
          y = 238 - 163 * (x / 552) ** 2;
        at(c, 600 + x, y, -x / 950, () => {
          for (const side of [-1, 1]) {
            c.fillStyle = "#72a288";
            c.fill(
              new Path2D(
                "M0 0 Q" +
                  side * 53 +
                  " 9 " +
                  side * 42 +
                  " 71 Q" +
                  side * 5 +
                  " 48 0 0",
              ),
            );
          }
          if (i % 2) c.scale(0.8, 0.8);
          marigold(c);
        });
      }
      for (const x of [118, 1082]) at(c, x, 1382, 0, () => marigold(c));
    }
  } else if (theme === 4) {
    c.fillStyle = "#e91e3e";
    c.fillRect(0, 0, 1200, 1500);
    for (let n = 0; n < 2; n++) {
      const colour = n ? base : "#ffbfd8",
        r = n ? 44 : 54;
      frame(c, 92, 22, colour, true);
      for (let i = 0; i <= 12; i++) {
        circle(c, 96 + 84 * i, 96, r, colour);
        circle(c, 96 + 84 * i, 1404, r, colour);
      }
      for (let i = 0; i <= 15; i++) {
        circle(c, 96, 96 + i * 87.2, r, colour);
        circle(c, 1104, 96 + i * 87.2, r, colour);
      }
    }
    tint();
    if (art)
      for (const [x, y] of [
        [176, 160],
        [1024, 1344],
      ])
        at(c, x, y, 0.28, () => berries(c));
  } else if (theme === 5) {
    tint();
    frame(c, 54, 152, accent);
    frame(c, 68, 148, accent);
    if (art) {
      at(c, 76, 105, 0.11, () => sprig(c));
      at(c, 1124, 1395, Math.PI + 0.11, () => sprig(c));
      at(c, 1106, 91, Math.PI / 2, () => sprig(c));
      at(c, 94, 1409, -Math.PI / 2, () => sprig(c));
    }
  } else if (theme === 6) {
    c.fillStyle = "#dc355455";
    for (let p = 0; p < 1500; p += 96) {
      c.fillRect(p, 0, 48, 1500);
      c.fillRect(0, p, 1200, 48);
    }
    frame(c, 78, 130, base, true);
    c.lineWidth = 5;
    frame(c, 96, 118, accent);
    tint();
    if (art) {
      at(c, 282, 119, -0.12, () => bow(c));
      at(c, 926, 1363, 0.09, () => bow(c));
    }
  } else if (theme === 7) {
    tint();
    c.lineWidth = 5;
    frame(c, 54, 82, "#7597c4");
    frame(c, 59, 79, "#fff");
    if (art)
      for (const [x, y, r] of [
        [158, 154, 112],
        [301, 126, 44],
        [1044, 1349, 109],
        [892, 1390, 44],
        [1071, 295, 58],
        [122, 1202, 57],
      ])
        chrome(c, x, y, r);
  } else if (theme === 8) {
    for (let p = -1500; p < 1220; p += 86) {
      c.fillStyle = (p + 1500) % 172 === 0 ? "#ba3531" : "#235882";
      c.fill(new Path2D("M" + p + " 0h47l1500 1500h-47Z"));
    }
    frame(c, 36, 0, base, true);
    tint();
    frame(c, 55, 0, "#285177");
    if (art) {
      at(c, 1036, 139, 0.16, () => stamp(c));
      at(c, 164, 1341, -0.22, () => {
        c.strokeStyle = "#a83231";
        c.lineWidth = 5;
        for (const r of [79, 91]) {
          c.beginPath();
          c.arc(0, 0, r, 0, tau);
          c.stroke();
        }
        c.fillStyle = accent;
        c.font = "bold 32px Georgia";
        c.textAlign = "center";
        c.fillText("JAN 1", 0, 11);
        for (const y of [-39, 39]) sparkle(c, 0, y, 13, accent);
      });
    }
  } else if (theme === 9) {
    for (const [x, y, colour] of [
      [0, 0, "#bda4ff"],
      [1200, 470, "#ff9bcc"],
      [550, 1500, "#acafff"],
      [950, 0, "#ffeb9e"],
    ] as const) {
      const g = c.createRadialGradient(x, y, 0, x, y, 780);
      g.addColorStop(0, colour);
      g.addColorStop(1, colour + "00");
      c.fillStyle = g;
      c.fillRect(0, 0, 1200, 1500);
    }
    tint();
    c.lineWidth = 5;
    frame(c, 48, 226, "#fff8eb");
    if (art)
      for (let i = 0; i < 48; i++) {
        const x = 45 + ((i * 107) % 1110),
          y = i % 2 ? 1280 + ((i * 37) % 200) : 24 + ((i * 79) % 209);
        if (x > 360 && x < 850) continue;
        sparkle(
          c,
          x,
          y,
          i % 5 ? 8 + (i % 17) : 51,
          i % 3 ? "#fffef0" : "#884eaa",
        );
      }
  } else if (theme === 10) {
    tint();
    c.strokeStyle = "#aaa2ff";
    c.lineWidth = 3;
    for (let i = 0; i < 6; i++) frame(c, 35 + i * 12, 220 - i * 10, "#aaa2ff");
    if (art) {
      for (const [x, y] of [
        [137, 131],
        [1063, 1369],
      ])
        at(c, x, y, 0, () => {
          c.scale(0.85, 0.85);
          mirrorBall(c);
        });
      for (const [x, y, r] of [
        [1050, 149, 69],
        [948, 105, 28],
        [135, 1330, 68],
        [255, 1360, 29],
      ])
        sparkle(c, x, y, r, accent);
    }
  } else if (theme === 11) {
    at(c, 600, 750, 0, () => {
      for (let i = 0; i < 36; i++) {
        c.rotate(tau / 36);
        c.fillStyle = i % 2 ? "#ff9e67" : "#f45030";
        c.fill(new Path2D("M0 0 Q310 60 1150 -108 L1150 97 Q300 125 0 0"));
      }
    });
    frame(c, 93, 201, base, true);
    c.lineWidth = 6;
    frame(c, 104, 192, "#e26427");
    tint();
    if (art)
      for (const [x, y] of [
        [172, 160],
        [1028, 1340],
      ]) {
        at(c, x, y, 0.1, () => {
          for (let i = 0; i < 14; i++) {
            c.rotate(tau / 14);
            c.fillStyle = "#a03319";
            c.fill(new Path2D("M-16 52 L0 113 L16 52Z"));
          }
          circle(c, 0, 0, 65, "#ffa831");
          circle(c, -22, -10, 6, "#76231c");
          circle(c, 22, -10, 6, "#76231c");
          c.strokeStyle = "#76231c";
          c.lineWidth = 5;
          c.stroke(new Path2D("M-24 14 Q0 46 24 14"));
        });
      }
  }
  c.restore();
}
