// Run with node scripts/tradition-images.mjs when the original sheet changes.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const dir = "public/traditions";
await mkdir(dir, { recursive: true });
const source = sharp("public/traditions.webp");
const { width, height } = await source.metadata();
if (width !== 1254 || height !== width)
  throw Error("Review the 4 × 4 tile coordinates before regenerating");

// The active poster and its export share just the original pixels they use.
for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15]) {
  await source
    .clone()
    .extract({
      left: Math.floor(((id % 4) * width) / 4),
      top: Math.floor((Math.floor(id / 4) * height) / 4),
      width: Math.ceil(width / 4),
      height: Math.ceil(height / 4),
    })
    .webp({ lossless: true, effort: 6 })
    .toFile(dir + "/" + id + ".webp");
}
// The country picker and the homepage use multiple small stamps at once.
for (const size of [512, 1024]) {
  const preview = source.clone().resize(size, size);
  await preview
    .clone()
    .avif({ quality: 76, effort: 5 })
    .toFile(dir + "/stamps-" + size + ".avif");
  await preview
    .clone()
    .webp({ quality: 91, effort: 5 })
    .toFile(dir + "/stamps-" + size + ".webp");
}
