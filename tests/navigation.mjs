import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.env.BASE || "http://127.0.0.1:3177/";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  reducedMotion: "reduce",
  viewport: { width: 1366, height: 820 },
});
page.setDefaultTimeout(6500);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const link = (name) => page.getByRole("link", { name, exact: true });
const button = (name) => page.getByRole("button", { name, exact: true });
const nav = page.locator("#main-nav");
const menu = ["Explore", "Reflect", "Create", "Play", "Midnight"];
const groups = {
  Reflect: {
    "Rewind 2026": "reflect/2026-wrapped",
    "Memory Scrapbook": "reflect/memory-museum",
    Gratitude: "reflect/gratitude",
    "Leave It in 2026": "reflect/leave-it",
  },
  Create: {
    "Vision Board Studio": "create/vision-board",
    "Bucket List": "create/bucket-list",
    "Letter to Future Self": "create/future-self",
    "Greeting Studio": "create/greeting",
    "Digital Goodies": "create/goodies",
    "Reset Lounge": "reset",
  },
  Play: {
    "2027 Era Quiz": "play/2027-era",
    Fortune: "play/fortune",
    "Party Games": "play/party-games",
    "Wish Jar": "play/wish-jar",
  },
};
async function checkMenu() {
  await nav.waitFor();
  assert.deepEqual(await nav.locator("a").allTextContents(), menu);
  assert.equal(
    await page
      .locator("header")
      .getByRole("link", { name: "Midnight", exact: true })
      .count(),
    1,
  );
}
try {
  await page.goto(base);
  assert.deepEqual(
    await page
      .locator(".journey > section")
      .evaluateAll((items) => items.map((i) => i.id)),
    ["wishing", "stories", "dream", "traditions", "play", "celebrate"],
  );
  await button("Turn the page to the midnight sky").press("Enter");
  await button("Menu").click();
  await checkMenu();
  await link("Reflect").click();
  for (const [section, group] of Object.entries(groups)) {
    const parent = base + section.toLowerCase() + "/";
    if (page.url() !== parent)
      await nav.getByText(section, { exact: true }).click();
    await page.waitForURL(parent);
    if (section === "Play") {
      await page.locator("main h2").first().waitFor();
      assert.deepEqual(
        await page.locator("main h2").allTextContents(),
        Object.keys(group),
      );
    }
    for (const [name, path] of Object.entries(group)) {
      if (section === "Reflect")
        await link(
          name === "Rewind 2026" ? "Turn the first page" : name,
        ).click();
      else if (section === "Create")
        await link(
          name === "Vision Board Studio" ? "Open the studio" : name,
        ).click();
      else await page.getByRole("heading", { name, exact: true }).click();
      await page.waitForURL(base + path + "/");
      await page
        .getByRole("heading", { name, exact: true, level: 1 })
        .waitFor();
      await checkMenu();
      assert.equal(await nav.locator("a[aria-current]").textContent(), section);
      if (name === "Rewind 2026") {
        await button("A trip").waitFor();
        await page.goto(base + "reflect/year-end/");
        await button("A trip").waitFor();
        assert.equal(await page.locator("textarea").count(), 1);
      }
      await link("Back to " + section).click();
      await page.waitForURL(parent);
    }
    console.log("PASS", section, "destinations and return links");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Menu").click();
  await checkMenu();
  await link("Explore").click();
  await page.waitForURL(base + "explore/");
  await button("Celebration Ideas").click();
  await button("Friends & parties").click();
  await page.waitForURL("**/#ideas-friends");
  await page.reload();
  const awards = page.getByRole("heading", { name: "The tiny awards show" });
  await awards.waitFor();
  await button("Before the Year Ends").click();
  const task = page.getByRole("checkbox").first();
  await task.check();
  await page.goBack();
  await awards.waitFor();
  await page.goForward();
  await task.waitFor();
  assert(await task.isChecked());
  await button("Celebration Ideas").click();
  await awards.waitFor();
  await button("Before the Year Ends").click();
  await page.reload();
  await page.locator("input:checked").waitFor();
  await button("New Year Around the World").click();
  await page.getByRole("heading", { name: "The Grape Theory" }).waitFor();
  await button("Privacy & saved work").click();
  await link("Before the Year Ends").click();
  await page.locator("input:checked").waitFor();
  console.log(
    "PASS Explore tabs, history, saved checklist and return from Saved work",
  );

  // Pre-existing records in an isolated browser profile. Names and keys predate the new menu.
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("hello-2027");
        open.onsuccess = () => {
          const tx = open.result.transaction("projects", "readwrite");
          const store = tx.objectStore("projects");
          store.put(["Return five things to their proper rooms"], "reset");
          store.put(["A moment to remember", ...Array(7).fill("")], "journal");
          store.put(["A kind word"], "thanks");
          store.put(["More adventures"], "wishes");
          store.put([], "museum");
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
        open.onerror = () => reject(open.error);
      }),
  );
  await button("Privacy & saved work").click();
  for (const name of [
    "Gratitude",
    "Wish Jar",
    "Memory Scrapbook",
    "Year-end journal",
    "Reset Lounge",
  ])
    await link(name).waitFor();
  await link("Year-end journal").click();
  await page.waitForURL(base + "reflect/year-end/");
  await page.waitForFunction(
    () => document.querySelector("textarea")?.value === "A moment to remember",
  );
  await button("Privacy & saved work").click();
  await link("Reset Lounge").click();
  await page.waitForURL(base + "reset/");
  await button("Space").click();
  await page.getByRole("heading", { name: /Fill one small bag/ }).waitFor();
  await button("Menu").click();
  await checkMenu();
  assert.equal(await nav.locator("a[aria-current]").textContent(), "Create");
  await link("Midnight").click();
  await page.waitForURL(base + "midnight/");
  await page.locator("select").waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS existing projects, mobile navigation, Midnight");
} finally {
  await browser.close();
}
