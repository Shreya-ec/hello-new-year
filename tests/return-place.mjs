import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1366, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: 812 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4800);
    const button = (name) => p.getByRole("button", { name, exact: true });
    const link = (name) => p.getByRole("link", { name, exact: true });
    const back = p
      .locator("header")
      .getByRole("button", { name: "Back", exact: true });
    const position = () => p.evaluate(() => Math.round(scrollY));
    const center = async (loc) => {
      await loc.evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
      await p.waitForTimeout(250);
      return position();
    };
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto(base);
    await button("Turn the page to the midnight sky").press("Enter");
    await link("Explore the experience").click();
    await button("More fun").click();
    const before = await center(link("Start a party game"));
    await link("Start a party game").click();
    await button("Would you rather").waitFor();
    await back.waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await back.click();
    await p.waitForURL(base + "*");
    await p.waitForTimeout(500);
    assert.equal(await position(), before);
    assert.equal(await button("More fun").getAttribute("aria-pressed"), "true");
    assert.equal(
      await p.locator("[data-progress]").getAttribute("data-progress"),
      "100",
    );
    await link("Explore all 10 traditions").click();
    await button("Japan").click();
    const y = await center(link("Vision Board Studio"));
    await link("Vision Board Studio").click();
    await link("Open the studio").waitFor();
    await back.click();
    await p.getByRole("heading", { name: "108 Chimes" }).waitFor();
    await p.waitForTimeout(520);
    assert.equal(await position(), y);
    await p.goto(base + "play/");
    await button("Spin for a surprise").waitFor();
    assert.equal(await back.count(), 0);
    await button("Spin for a surprise").click();
    await p.waitForURL(/play\/.+\//);
    await back.click();
    await button("Spin for a surprise").waitFor();
    assert(await button("Spin for a surprise").isEnabled());
    await p.getByRole("heading", { name: "2027 Era Quiz" }).click();
    await button("Hosting brunch").click();
    for (let i = 0; i < 4; i++) await button("Skip").click();
    const quizY = await center(link("Host a game"));
    await link("Host a game").click();
    await button("2026 memory quiz").waitFor();
    await back.click();
    await link("Host a game").waitFor();
    await p.waitForTimeout(520);
    assert.equal(await position(), quizY);
    await link("Host a game").click();
    await button("Would you rather").click();
    const first = p.locator("main .chip").first();
    await first.click();
    const choice = await first.innerText();
    if (width < 961) await button("Menu").click();
    await p
      .locator("#main-nav")
      .getByText("Celebrate", { exact: true })
      .click();
    await button(width < 500 ? "Next destination" : "Japan").waitFor();
    await back.click();
    await first.waitFor();
    assert.equal(await first.innerText(), choice);
    await p.close();
    console.log(
      "PASS return to selected wish, country, scroll and wheel",
      width,
    );
  }
} finally {
  await browser.close();
}
