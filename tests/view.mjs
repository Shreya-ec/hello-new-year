import { chromium } from "playwright-core";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
page.on("pageerror", (e) => console.log(e.message));
for (const route of process.argv.slice(2)) {
  const [path, width, height] = route.split(":");
  await page.setViewportSize({ width: +width, height: +height });
  const res = await page.goto("http://127.0.0.1:3177/" + path);
  await page.waitForTimeout(700);
  await page.evaluate(() => document.fonts.ready);
  console.log(
    path,
    res.status(),
    await page.evaluate(() => document.body.scrollWidth),
  );
  await sharp(await page.screenshot())
    .resize({ width: Math.min(+width, 1024) })
    .png()
    .toFile("../../work/" + path.replaceAll("/", "-") + width + ".png");
}
await browser.close();
