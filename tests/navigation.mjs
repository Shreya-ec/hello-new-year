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
const menu = ["Reflect", "Play", "Create", "Celebrate", "Midnight"];
const groups = {
  Reflect: {
    "Rewind 2026": "reflect/2026-wrapped",
    "Leave It in 2026": "reflect/leave-it",
  },
  Create: {
    "Vision Board Studio": "create/vision-board",
    "Bucket List": "create/bucket-list",
    "Letter to Future Self": "create/future-self",
    "Greeting Cards": "create/greeting",
    "Wallpapers & Printables": "create/goodies",
    "Guided Reset": "reset",
  },
  Play: {
    "2027 Era Quiz": "play/2027-era",
    "Fortune Cards": "play/fortune",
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
    ["stories", "wish-jar", "play", "dream", "traditions", "celebrate"],
  );
  await button("Turn the page to the midnight sky").press("Enter");
  const enterJourney = async () => {
    await page.locator("header").waitFor({ state: "hidden" });
    await link("Let’s begin").click();
    await page.locator('header[data-reading="stories"]').waitFor();
  };
  await enterJourney();
  await checkMenu();
  await link("Reflect").click();
  await page.locator('header[data-reading="stories"]').waitFor();
  await page.locator("#play").evaluate((el) => el.scrollIntoView());
  await page.locator('header[data-reading="play"]').waitFor();
  await link("Reflect").click();
  await page.locator('header[data-reading="stories"]').waitFor();
  await page.locator("header .brand").click();
  await page.waitForFunction(() => scrollY === 0);
  await enterJourney();
  await link("Reflect").click();
  for (const [section, group] of Object.entries(groups)) {
    const anchor = { Reflect: "stories", Create: "dream", Play: "play" }[
      section
    ];
    const parent = base + "#" + anchor;
    if (page.url() !== parent)
      await nav.getByText(section, { exact: true }).click();
    await page.waitForURL(parent);
    if (section === "Play") {
      await page.locator("#play h3").first().waitFor();
      assert.deepEqual(await page.locator("#play h3").allTextContents(), [
        "Reveal your fortune",
        "Discover your era",
        "Party Games",
      ]);
    }
    for (const [name, path] of Object.entries(group)) {
      if (section === "Reflect")
        await link(
          name === "Rewind 2026" ? "Revisit my year" : "Let it go",
        ).click();
      else if (section === "Create") {
        if (name === "Wallpapers & Printables" || name === "Guided Reset") {
          assert.equal(await link(name).count(), 0);
          await link("All creative tools").click();
          await page.waitForURL(base + "create/#tools");
        }
        await link(
          name === "Vision Board Studio" ? "Start creating" : name,
        ).click();
      } else if (name === "Wish Jar") {
        await link("Wish Jar").click();
        await page.waitForURL(base + "#wish-jar");
        await link("Create my Wish Jar").click();
      } else {
        const invitation = {
          "2027 Era Quiz": "Discover your era",
          "Fortune Cards": "Reveal your fortune",
        };
        await link(invitation[name] ?? name).click();
      }
      await page.waitForURL(
        base +
          path +
          "/" +
          (name === "Vision Board Studio"
            ? "#template-0"
            : name === "Rewind 2026"
              ? "#quick"
              : ""),
      );
      await page
        .getByRole("heading", { name, exact: true, level: 1 })
        .waitFor();
      await checkMenu();
      assert.equal(await nav.locator("a[aria-current]").textContent(), section);
      if (name === "Rewind 2026") {
        await button("A trip").waitFor();
        const alias = await browser.newPage();
        await alias.goto(base + "reflect/year-end/");
        await alias.getByRole("button", { name: "A trip" }).waitFor();
        assert.equal(await alias.locator("textarea").count(), 1);
        await alias.close();
        await button("A trip").waitFor();
        assert.equal(await page.locator("textarea").count(), 1);
      }
      await page
        .locator("header")
        .getByRole("button", { name: "Back", exact: true })
        .click();
      if (
        name === "Wish Jar" ||
        name === "Wallpapers & Printables" ||
        name === "Guided Reset"
      ) {
        await page.waitForURL(
          base + (name === "Wish Jar" ? "#wish-jar" : "create/#tools"),
        );
        await page.goBack();
      }
      await page.waitForURL(parent);
      await page.locator("header[data-reading=" + anchor + "]").waitFor();
    }
    console.log("PASS", section, "destinations and return links");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Menu").click();
  await checkMenu();
  await link("Celebrate").click();
  await page.waitForURL(base + "#traditions");
  await link("Explore all 10 traditions").click();
  await button("Celebration Ideas").click();
  await page.waitForURL(base + "explore/#ideas");
  await button("Friends & parties").click();
  await page.waitForURL("**/#ideas-friends");
  await page.reload();
  const awards = page.getByRole("heading", { name: "The tiny awards show" });
  await awards.waitFor();
  await button("Year-end rituals").click();
  const task = page.getByRole("checkbox").first();
  await task.check();
  await page.goBack();
  await awards.waitFor();
  await page.goForward();
  await task.waitFor();
  assert(await task.isChecked());
  await button("Friends & parties").click();
  await awards.waitFor();
  await button("Year-end rituals").click();
  await page.reload();
  await page.locator("input:checked").waitFor();
  await button("World Traditions").click();
  await page.getByRole("heading", { name: "The Grape Theory" }).waitFor();
  await button("Privacy & saved work").click();
  const library = page.getByRole("dialog", { name: "Privacy and saved work" });
  assert.doesNotMatch(
    await library.innerText(),
    /anonymous usage counts|turn off anonymous/i,
  );
  await link("Year-end rituals").click();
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
    "Rewind 2026 · Gratitude",
    "My wishes",
    "Memory Scrapbook",
    "Year-end journal",
    "Guided Reset",
  ])
    await link(name).waitFor();
  await link("Year-end journal").click();
  await page.waitForURL(base + "reflect/year-end/");
  await page.waitForFunction(
    () => document.querySelector("textarea")?.value === "A moment to remember",
  );
  await button("Privacy & saved work").click();
  await link("Guided Reset").click();
  await page.waitForURL(base + "reset/");
  await button("Tidy your space").click();
  await page.getByRole("heading", { name: /Fill one small bag/ }).waitFor();
  await button("Menu").click();
  await checkMenu();
  assert.equal(await nav.locator("a[aria-current]").textContent(), "Create");
  await link("Midnight").click();
  await page.waitForURL(base + "#celebrate");
  await page.locator("header[data-reading=celebrate]").waitFor();
  assert.equal(await button("Make a wish").count(), 0);
  assert.equal(await button("Celebration card").count(), 0);
  await link("Celebrate with me").click();
  await page.waitForURL(base + "midnight/");
  await button("Make a wish").click();
  await page.getByRole("heading", { name: "My midnight wish" }).waitFor();
  await button("Close").click();
  await button("Celebration card").click();
  await page.locator("main canvas").waitFor();
  await button("Close").click();
  await page.locator("select").waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS existing projects, mobile navigation, Midnight");
} finally {
  await browser.close();
}
