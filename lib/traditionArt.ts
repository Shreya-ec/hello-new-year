import type { traditions } from "./traditions";
export type Story = (typeof traditions)[number];
// Object positions in the four-by-four transparent contact sheet.
const tiles = {
  grape: 0,
  case: 1,
  wave: 2,
  bell: 3,
  biscuit: 4,
  chair: 5,
  cake: 6,
  lentils: 7,
  fruit: 8,
  oliebol: 9,
  coin: 10,
  star: 14,
  heart: 15,
};
type Tile = keyof typeof tiles;
const accents: Partial<Record<Story["motif"], Tile>> = {
  cake: "coin",
  lentils: "coin",
  case: "heart",
  biscuit: "heart",
  fruit: "coin",
};
function tileId(motif: Story["motif"], i: number) {
  if (motif === "grapes") return tiles.grape;
  if (motif === "wave" || i % 2 === 0) return tiles[motif];
  return tiles[accents[motif] ?? "star"];
}

// Each cutout's centre and width are percentages of its art strip.
const cluster = [
  [10, 42, 26, 8],
  [28, 69, 25, -35],
  [43, 23, 25, 48],
  [60, 60, 26, 72],
  [78, 29, 25, -12],
  [94, 66, 25, 66],
];
const border = [
  [8, 41, 34, -19],
  [38, 26, 13, 10],
  [66, 37, 38, 13],
  [94, 74, 15, -9],
];
const waves = [
  [
    [8, 36, 32, -16],
    [33, 68, 26, 13],
    [60, 32, 32, -8],
    [90, 53, 37, 12],
  ],
  [
    [13, 55, 38, 15],
    [50, 38, 33, -7],
    [86, 57, 37, -12],
  ],
];
export function decorations(motif: Story["motif"], bottom: boolean) {
  const grapes = motif === "grapes";
  const elements = grapes
    ? cluster
    : motif === "wave"
      ? waves[Number(bottom)]
      : border;
  return elements.map(([x, y, w, rotation], i) => {
    return {
      id: tileId(motif, i),
      x: bottom ? 100 - x : x,
      y: bottom ? 100 - y : y,
      w,
      rotation: bottom ? -rotation : rotation,
      number: grapes ? (bottom ? 12 - i : i + 1) : null,
    };
  });
}

export const tileUrl = (id: number) => "/traditions/" + id + ".webp";

// Two opposing corners on screen. The portrait export keeps its full-width strips.
// Positions and sizes are relative to the width so long stories cannot stretch the art.
const bunch = [
  [8, 16, 16, -28],
  [19, 8, 16, 22],
  [25, 17, 15, 54],
  [35, 8, 14, -24],
  [45, 14, 14, 11],
  [59, 7, 12, 47],
];
const keepsakes = [
  [14, 12, 24, -13],
  [31, 9, 10, 16],
  [43, 15, 14, 13],
];
const surf = [
  [10, 14, 21, -12],
  [25, 9, 17, 4],
  [40, 14, 18, 9],
  [54, 8, 12, -8],
];

export function cornerArt(motif: Story["motif"], bottom: boolean) {
  const layout =
    motif === "grapes" ? bunch : motif === "wave" ? surf : keepsakes;
  // Seven waves in total, four above the story and three below.
  const items = bottom && motif === "wave" ? layout.slice(0, 3) : layout;
  return items.map(([x, y, w, rotation], i) => ({
    id: tileId(motif, i),
    x,
    y,
    w,
    rotation: bottom ? -rotation : rotation,
    number: motif === "grapes" ? (bottom ? 12 - i : i + 1) : null,
  }));
}
