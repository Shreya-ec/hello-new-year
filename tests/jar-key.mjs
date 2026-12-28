import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const base = process.env.BASE || "http://127.0.0.1:3192/";
assert(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
const url = base + "play/wish-jar/";
const browser = await chromium.launch({ channel: "chrome" });
const click = (page, name) =>
  page.getByRole("button", { name, exact: true }).click();
const errors = [];
async function page(width) {
  const p = await browser.newPage({
    viewport: { width, height: width === 320 ? 568 : 844 },
    hasTouch: width < 500,
    isMobile: width < 500,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(9000);
  p.on("pageerror", (err) => errors.push(err.message));
  await p.goto(url);
  return p;
}
async function checkLayout(p, name) {
  await p.evaluate(() => document.fonts.ready);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  if (process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/key-" + name + ".png",
      mask: [p.locator("code"), p.locator("input[type=password]")],
      fullPage: true,
    });
}
try {
  const owner = await page(1280);
  await owner.getByLabel("First name or nickname").fill("Test");
  await click(owner, "Create my Wish Jar");
  const code = await owner.locator("code").textContent();
  assert(/^[a-f0-9]{32}$/.test(code));
  await checkLayout(owner, "desktop");
  // Only use this test jar's freshly generated value in the isolated browser.
  await owner.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await click(owner, "Copy code");
  await owner.getByText(/Code copied/).waitFor();
  assert(
    await owner.evaluate(
      async (expected) => (await navigator.clipboard.readText()) === expected,
      code,
    ),
  );
  await owner.evaluate(() => navigator.clipboard.writeText("fallback test"));
  await owner.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    }),
  );
  await click(owner, "Copy code");
  await owner.evaluate(() => {
    delete navigator.clipboard;
  });
  assert(
    await owner.evaluate(
      async (expected) => (await navigator.clipboard.readText()) === expected,
      code,
    ),
  );
  await owner.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    }),
  );
  await click(owner, "Copy code");
  await owner.getByText(/Copy is blocked/).waitFor();
  assert(
    await owner.evaluate(
      (expected) =>
        String(window.getSelection()).replace(/\s+/g, "") === expected,
      code,
    ),
  );
  await owner.setViewportSize({ width: 320, height: 568 });
  await checkLayout(owner, "manual");
  const [file] = await Promise.all([
    owner.waitForEvent("download"),
    click(owner, "Save key file"),
  ]);
  const buffer = await readFile(await file.path());
  assert(buffer.toString().includes(code));
  await click(owner, "I’ve saved my code");
  await owner.getByText("Manage private jar").waitFor();
  assert.equal(await owner.getByText(/Local preview/).count(), 0);
  const second = await page(390);
  await second.getByRole("button", { name: /Already have a jar/ }).click();
  const input = second.getByLabel("Private recovery code");
  const chooseFile = async (buffer) => {
    const [picker] = await Promise.all([
      second.waitForEvent("filechooser"),
      click(second, "Choose key file"),
    ]);
    await picker.setFiles({
      name: file.suggestedFilename(),
      mimeType: "text/plain",
      buffer,
    });
  };
  await chooseFile(Buffer.from("not a jar file"));
  await second.getByText(/Couldn’t read/).waitFor();
  assert.equal(await input.inputValue(), "");
  await chooseFile(buffer);
  await second.getByText(/Key loaded/).waitFor();
  assert((await input.inputValue()) === code);
  await checkLayout(second, "import");
  await click(second, "Open my jar");
  await second.getByText("Manage private jar").waitFor();
  await second.getByText("Manage private jar").click();
  await click(second, "Delete jar");
  await click(second, "Confirm");
  await second.getByLabel("First name or nickname").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS copy, fallback, denied selection, download, invalid file and recovery from a second browser",
  );
} finally {
  await browser.close();
}
