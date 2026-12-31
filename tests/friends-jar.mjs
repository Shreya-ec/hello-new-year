import { unzipSync } from "fflate";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const base = process.env.BASE || "http://127.0.0.1:3192/";
assert(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
const url = base + "play/wish-jar/";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
const button = (page, name) => page.getByRole("button", { name, exact: true });
const tap = (page, name) => button(page, name).tap();
async function phone(width) {
  const context = await browser.newContext({
    viewport: { width, height: width === 320 ? 568 : 844 },
    isMobile: true,
    hasTouch: true,
  });
  const p = await context.newPage();
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => errors.push(e.message));
  return p;
}
async function shot(p, name) {
  await p.waitForTimeout(250);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
}
try {
  const [owner, guest, second] = await Promise.all([
    phone(390),
    phone(320),
    phone(430),
  ]);
  await owner.goto(url);
  await owner.getByLabel("First name or nickname").waitFor();
  const follow = (name) => owner.getByRole("link", { name, exact: true }).tap();
  assert.equal(
    await owner.getByRole("link", { name: "My wishes", exact: true }).count(),
    0,
  );
  await tap(owner, "Privacy & saved work");
  await follow("My wishes");
  await owner.waitForURL("**/saved/wishes/");
  await owner.getByLabel("My wish for 2027").fill("Just for me");
  await tap(owner, "Save wish");
  await button(owner, "Open wish 1").waitFor();
  await owner.goto(url);
  await owner.getByLabel("First name or nickname").waitFor();
  await shot(owner, "jar-new");
  assert(
    await owner
      .locator('[data-mode="sample"]')
      .evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .some((a) => a.playState === "running"),
      ),
  );
  await tap(owner, "Open a sample wish");
  const sample = owner.getByRole("dialog", { name: "Sample wish" });
  const firstExample = await sample.locator("p").innerText();
  await tap(owner, "Read another wish");
  assert.notEqual(await sample.locator("p").innerText(), firstExample);
  await tap(owner, "Close sample");
  await owner.emulateMedia({ reducedMotion: "reduce" });
  await owner.waitForTimeout(300);
  assert.equal(
    await owner
      .locator('[data-mode="sample"]')
      .evaluate((el) =>
        el
          .getAnimations({ subtree: true })
          .some((a) => a.playState === "running"),
      ),
    false,
  );
  await owner.emulateMedia({ reducedMotion: "no-preference" });
  await owner.getByLabel("First name or nickname").fill("Anya");
  await tap(owner, "Create my Wish Jar");
  await owner.locator("code").waitFor();
  const code = await owner.locator("code").textContent();
  assert.match(code, /^[0-9a-f]{32}$/);
  await tap(owner, "I’ve saved my code");
  await button(owner, "Invite friends").waitFor();
  await shot(owner, "jar-home");
  await owner.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data) => {
        window.invitation = data.url;
      },
    });
  });
  await tap(owner, "Invite friends");
  const invite = await owner.evaluate(() => window.invitation);
  assert(invite.startsWith(url + "#jar=") && !invite.includes(code));
  await owner.evaluate(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
  });
  await tap(owner, "Invite friends");
  assert.equal(await owner.getByLabel("Invitation link").inputValue(), invite);
  // The same invitation should open the inbox for its owner, even in a new tab.
  const ownLink = await owner.context().newPage();
  ownLink.setDefaultTimeout(7000);
  await ownLink.goto(invite);
  await button(ownLink, "Write myself a wish").waitFor();
  assert.equal(
    await ownLink.getByLabel("Your wish", { exact: true }).count(),
    0,
  );
  await ownLink.setViewportSize({ width: 320, height: 568 });
  await shot(ownLink, "jar-owner");
  assert(
    await button(ownLink, "Write myself a wish").evaluate(
      (el) => el.getBoundingClientRect().bottom <= innerHeight,
    ),
  );
  await tap(ownLink, "Write myself a wish");
  assert.equal(await ownLink.getByLabel("Your name (optional)").count(), 0);
  const wish = ownLink.getByLabel("Your wish", { exact: true });
  await wish.fill("Dear me, keep painting");
  await tap(ownLink, "Back to my jar");
  await tap(ownLink, "Continue my wish");
  assert.equal(await wish.inputValue(), "Dear me, keep painting");
  await shot(ownLink, "jar-self");
  await tap(ownLink, "Save to my jar");
  await ownLink.getByText("1 wish · 1 unopened").waitFor();
  await ownLink.reload();
  await tap(ownLink, "Open received wish 1, unread");
  const personal = ownLink.getByRole("dialog", { name: "Received wish" });
  assert.match(await personal.innerText(), /Dear me, keep painting/);
  assert.match(await personal.innerText(), /From Anya/);
  await tap(ownLink, "Share this wish");
  const solo = ownLink.getByRole("dialog", { name: "Wish Jar Story" });
  await solo.getByRole("img").waitFor();
  assert.equal(
    await solo.getByRole("img").getAttribute("alt"),
    "Story preview. Dear me, keep painting",
  );
  await shot(ownLink, "jar-solo");
  await ownLink.evaluate(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await tap(ownLink, "Share story");
  await solo.getByText(/choose it from your photos/).waitFor();
  await tap(ownLink, "Back to wish");
  await ownLink.getByLabel("Wish options").tap();
  await tap(ownLink, "Remove this wish");
  await tap(ownLink, "Delete wish");
  await ownLink.getByText("0 wishes", { exact: true }).waitFor();
  await ownLink.close();

  await guest.goto(invite);
  await guest.getByLabel("Your wish", { exact: true }).waitFor();
  await guest.getByRole("link", { name: "Go to my jar" }).tap();
  await guest.getByLabel("Private recovery code").waitFor();
  await guest.goBack();
  await guest.getByLabel("Your wish", { exact: true }).waitFor();
  await shot(guest, "jar-guest");
  await guest
    .getByLabel("Your wish", { exact: true })
    .fill("More train rides together.");
  await guest.getByLabel("Your name (optional)").fill("Sam");
  await tap(guest, "Drop it in the jar");
  await guest.getByText("Your wish is in", { exact: false }).waitFor();
  await shot(guest, "jar-dropping");
  await guest.waitForTimeout(940);
  await shot(guest, "jar-sent");
  await guest.getByRole("link", { name: "Create your own Wish Jar" }).tap();
  await guest.getByLabel("First name or nickname").waitFor();
  await guest.goto(invite);
  await guest
    .getByLabel("Your wish", { exact: true })
    .fill("A house full of books");
  await tap(guest, "Drop it in the jar");
  await guest.getByText("Your wish is in", { exact: false }).waitFor();
  await owner.reload();
  await owner.getByText(/2 wishes · 2 unopened/).waitFor();
  await shot(owner, "jar-notes");
  await tap(owner, "Open received wish 1, unread");
  const dialog = owner.getByRole("dialog", { name: "Received wish" });
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /More train rides together/);
  assert.match(await dialog.innerText(), /From Sam/);
  await shot(owner, "jar-card");
  await tap(owner, "Share this wish");
  const collection = owner.getByRole("dialog", { name: "Wish Jar Story" });
  const image = collection.getByRole("img");
  await image.waitFor();
  assert.equal(
    await image.getAttribute("alt"),
    "Story preview. More train rides together.",
  );
  assert.doesNotMatch(
    await collection.innerText(),
    /Sam|house full of books|Anya|#jar=/,
  );
  await shot(owner, "jar-individual");
  const [individual] = await Promise.all([
    owner.waitForEvent("download"),
    tap(owner, "Download"),
  ]);
  const singleBytes = await readFile(await individual.path());
  const singleMeta = await sharp(singleBytes).metadata();
  assert.deepEqual([singleMeta.width, singleMeta.height], [1080, 1920]);
  assert.equal(individual.suggestedFilename(), "Hello-2027-Wish.png");
  await owner.evaluate(() => {
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => true,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data) => {
        window.singlePayload = [
          Object.keys(data),
          data.text,
          data.files.map((f) => [f.name, f.type, f.size]),
        ];
      },
    });
  });
  await tap(owner, "Share story");
  assert.deepEqual(await owner.evaluate(() => window.singlePayload), [
    ["files", "text"],
    "Start your own Wish Jar at https://hellonewyear.pages.dev/play/wish-jar/",
    [["Hello-2027-Wish.png", "image/png", singleBytes.length]],
  ]);
  await tap(owner, "Back to wish");
  assert.match(await dialog.innerText(), /From Sam/);
  await tap(owner, "Close wish");
  const preview = "Preview all wishes as a Story";
  await tap(owner, preview);
  await image.waitFor();
  const caption = await image.getAttribute("alt");
  assert.match(caption, /More train rides together./);
  assert.match(caption, /A house full of books/);
  assert.doesNotMatch(caption, /Sam|Just for me|Anya|#jar=/);
  assert(!caption.includes(firstExample));
  await shot(owner, "jar-collection");
  const [story] = await Promise.all([
    owner.waitForEvent("download"),
    tap(owner, "Download"),
  ]);
  const bytes = await readFile(await story.path());
  const meta = await sharp(bytes).metadata();
  assert.deepEqual([meta.width, meta.height], [1080, 1920]);
  await owner.evaluate(() => {
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => false,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data) => {
        window.storyCaption = data.text;
        window.attachments = data.files.map((f) => [f.name, f.type, f.size]);
      },
    });
  });
  const unexpected = [];
  const onDownload = () => unexpected.push("download");
  owner.on("download", onDownload);
  await tap(owner, "Share story");
  await collection.getByText(/choose it from your photos/).waitFor();
  await owner.evaluate(() =>
    Object.defineProperty(navigator, "canShare", { value: () => true }),
  );
  await tap(owner, "Share story");
  assert.equal(
    await owner.evaluate(() => window.storyCaption),
    "Start your own Wish Jar at https://hellonewyear.pages.dev/play/wish-jar/",
  );
  assert.deepEqual(await owner.evaluate(() => window.attachments), [
    [story.suggestedFilename(), "image/png", bytes.length],
  ]);
  await owner.evaluate(() =>
    Object.defineProperty(navigator, "share", {
      value: async () => {
        throw new DOMException("Cancelled", "AbortError");
      },
    }),
  );
  await tap(owner, "Share story");
  await owner.waitForTimeout(150);
  assert.deepEqual(unexpected, []);
  owner.off("download", onDownload);
  await tap(owner, "Close Story");
  await owner.reload();
  await owner.getByText(/2 wishes · 1 unopened/).waitFor();
  assert.equal(
    await owner.getByRole("link", { name: "My wishes", exact: true }).count(),
    0,
  );
  await tap(owner, "Privacy & saved work");
  await follow("My wishes");
  await owner.waitForURL("**/saved/wishes/");
  await button(owner, "Open wish 1").waitFor();
  assert.equal(await button(owner, "Open wish 2").count(), 0);
  await owner.goto(url);
  await owner.getByText("Manage private jar").tap();
  await tap(owner, "Pause invitations");
  await button(owner, "Resume invitations").waitFor();
  await guest.reload();
  await guest.getByText(/isn’t accepting wishes/).waitFor();
  await tap(owner, "Resume invitations");
  await button(owner, "Pause invitations").waitFor();
  await second.goto(invite);
  await second.getByRole("link", { name: "Go to my jar" }).tap();
  await second.getByLabel("Private recovery code").fill(code);
  await tap(second, "Open my jar");
  await tap(second, "Open received wish 2, unread");
  await second.getByLabel("Wish options").tap();
  await tap(second, "Remove this wish");
  await tap(second, "Delete wish");
  await second.getByText("1 wish", { exact: true }).waitFor();
  assert.equal(await button(second, preview).count(), 0);
  await tap(owner, "Refresh wishes");
  await owner.getByText("1 wish", { exact: true }).waitFor();
  assert.equal(await button(owner, preview).count(), 0);
  for (let i = 1; i <= 6; i++) {
    await guest.reload();
    await guest
      .getByLabel("Your wish", { exact: true })
      .fill("Note " + i + " " + (i === 4 ? "A".repeat(300) : "Stay curious"));
    await tap(guest, "Drop it in the jar");
    await guest.getByText("Your wish is in", { exact: false }).waitFor();
  }
  await tap(owner, "Refresh wishes");
  await owner.getByText(/7 wishes · 6 unopened/).waitFor();
  await tap(owner, preview);
  await image.waitFor();
  const collage = await image.getAttribute("alt");
  for (let i = 1; i <= 6; i++)
    assert.equal(collage.split("Note " + i).length, 2);
  assert.match(collage, /More train rides/);
  assert.doesNotMatch(collage, /house full of books|Just for me|Sam/);
  assert.equal(await button(owner, "Next Story slide").count(), 0);
  await shot(owner, "jar-collage");
  const [poster] = await Promise.all([
    owner.waitForEvent("download"),
    tap(owner, "Download"),
  ]);
  const posterBytes = await readFile(await poster.path());
  assert.equal(poster.suggestedFilename(), "Hello-2027-Wishes.png");
  const posterInfo = await sharp(posterBytes).metadata();
  assert.deepEqual([posterInfo.width, posterInfo.height], [1080, 1920]);
  await owner.evaluate(() => {
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => true,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async ({ files }) => {
        window.poster = files.map((f) => [f.name, f.type, f.size]);
      },
    });
  });
  await tap(owner, "Share story");
  assert.deepEqual(await owner.evaluate(() => window.poster), [
    [poster.suggestedFilename(), "image/png", posterBytes.length],
  ]);
  await tap(owner, "Larger text slides");
  await image.waitFor();
  const labels = [];
  for (;;) {
    labels.push(await image.getAttribute("alt"));
    const next = button(owner, "Next Story slide");
    if (await next.isDisabled()) break;
    await next.tap();
  }
  assert(labels.length > 1);
  for (const label of labels) assert(label.includes(" · "));
  const joined = labels.join(" ");
  for (let i = 1; i <= 6; i++)
    assert.equal(joined.split("Note " + i).length, 2);
  assert.match(joined, /More train rides/);
  assert.doesNotMatch(joined, /house full of books|Just for me|Sam/);
  await shot(owner, "jar-pages");
  const [archive] = await Promise.all([
    owner.waitForEvent("download"),
    tap(owner, "Download ZIP"),
  ]);
  const files = unzipSync(await readFile(await archive.path()));
  assert.equal(Object.keys(files).length, labels.length);
  for (const bytes of Object.values(files)) {
    const info = await sharp(bytes).metadata();
    assert.deepEqual([info.width, info.height], [1080, 1920]);
  }
  await owner.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      value: async ({ files }) => {
        window.multi = files.map((f) => f.name);
      },
    });
    Object.defineProperty(navigator, "canShare", { value: () => true });
  });
  await tap(owner, "Share all slides");
  assert.deepEqual(
    await owner.evaluate(() => window.multi),
    Object.keys(files),
  );
  await tap(owner, "Close Story");
  await tap(owner, "Draw an unopened wish");
  await dialog.waitFor();
  assert.match(await dialog.innerText(), /Note [1-6]/);
  await tap(owner, "Close wish");
  await owner.getByText(/7 wishes · 5 unopened/).waitFor();
  await owner.setViewportSize({ width: 1366, height: 820 });
  await shot(owner, "jar-desktop");
  await second.getByText("Manage private jar").tap();
  await tap(second, "Sign out");
  await tap(second, "Confirm");
  await second.getByLabel("First name or nickname").waitFor();
  await tap(owner, "Delete jar");
  await tap(owner, "Confirm");
  await owner.getByLabel("First name or nickname").waitFor();
  await guest.reload();
  await guest.getByText(/isn’t accepting wishes/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS create, invite, individual wish sharing, full-jar Stories, ZIP and batch sharing, privacy, recovery, unread, pause, logout, delete and personal wishes",
  );
} finally {
  await browser.close();
}
