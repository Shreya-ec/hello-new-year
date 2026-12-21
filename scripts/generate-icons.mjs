import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const asset = (name) => new URL(`../public/${name}`, import.meta.url);
const svg = await readFile(asset("favicon.svg"), "utf8");

// Render each size directly from the paths so small details stay pixel aligned.
function render(size) {
  const source = svg.replace("<svg ", `<svg width="${size}" height="${size}" `);
  return sharp(Buffer.from(source));
}

// An ICO directory followed by its PNG frames, smallest first.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map((size) => render(size).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
for (const [i, size] of sizes.entries()) {
  const entry = header.subarray(6 + i * 16);
  entry[0] = entry[1] = size;
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(frames[i].length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += frames[i].length;
  if (size <= 32) await writeFile(asset(`favicon-${size}x${size}.png`), frames[i]);
}
await writeFile(asset("favicon.ico"), Buffer.concat([header, ...frames]));

// iOS applies its own corner mask. Extend the navy to the edges.
const background = svg.match(/<rect[^>]*fill="(#[0-9a-f]{6})"/i)[1];
const apple = await render(180).flatten({ background }).png().toBuffer();
await writeFile(asset("apple-touch-icon.png"), apple);
