import assert from "node:assert/strict";

export async function expectSharePreview(page, trigger, expectedSize) {
  const downloads = [];
  const capture = (file) => downloads.push(file.suggestedFilename());
  page.on("download", capture);
  try {
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Share image" });
    const size = await dialog.getByRole("img").evaluate(async (image) => {
      await image.decode();
      return (await (await fetch(image.src)).blob()).size;
    });
    assert(size > 1000);
    if (expectedSize !== undefined) assert.equal(size, expectedSize);
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.deepEqual(downloads, []);
  } finally {
    page.off("download", capture);
  }
}
