import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { traditions } from "../lib/traditions.ts";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  async function open(path) {
    // New profile per URL so neither a saved selection nor the sender's session can help.
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (e) => errors.push(e.message));
    const response = await page.goto(base + path);
    assert.equal(response.status(), 200, path);
    return page;
  }

  for (const { country, title } of traditions) {
    const page = await open("explore/#traditions-" + country.toLowerCase());
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    await page.close();
  }
  console.log("PASS", traditions.length, "country-specific tradition links");

  for (const [fragment, name] of [
    ["2026-memory-quiz", "2026 memory quiz"],
    ["would-you-rather", "Would you rather"],
    ["most-likely-to", "Most likely to"],
  ]) {
    const page = await open("play/party-games/#" + fragment);
    await page.getByRole("heading", { name, exact: true }).waitFor();
    await page.getByRole("button", { name: "Other games" }).tap();
    await page.getByRole("button", { name, exact: true }).waitFor();
    await page.close();
  }
  console.log("PASS three playable game links and return to the game selector");

  for (const [path, target] of [
    [
      "reflect/2026-wrapped/#quick",
      (p) => p.getByRole("button", { name: "Open all six chapters" }),
    ],
    [
      "reflect/2026-wrapped/",
      (p) => p.getByRole("button", { name: "See my recap" }),
    ],
    ["reflect/leave-it/", (p) => p.getByRole("checkbox").first()],
    [
      "play/2027-era/",
      (p) => p.getByRole("button", { name: "Under a blanket" }),
    ],
    ["play/fortune/", (p) => p.getByRole("button", { name: "Moon" })],
    ["play/wish-jar/", (p) => p.getByLabel("First name or nickname")],
    ["midnight/#card", (p) => p.getByLabel(/Sign your card/)],
    ["create/greeting/", (p) => p.getByLabel("Theme & palette")],
  ]) {
    const page = await open(path);
    await target(page).waitFor();
    if (path === "create/greeting/") {
      await page.evaluate(() => {
        navigator.canShare = (data) => !data.text;
        navigator.share = async ({ files }) => {
          window.file = files[0].type;
        };
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async (text) => {
              window.copied = text;
            },
          },
        });
      });
      await page.getByRole("button", { name: "Share", exact: true }).tap();
      await page.getByRole("button", { name: "Copy link", exact: true }).tap();
      assert.equal(
        await page.evaluate(() => window.copied),
        "https://hellonewyear.pages.dev/create/greeting/",
      );
      assert.equal(await page.evaluate(() => window.file), "image/png");
    }
    console.log("PASS", path);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
