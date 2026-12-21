import { notice } from "./notice";
export function download(data: Blob, name: string) {
  const url = URL.createObjectURL(data),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  notice("Download requested · " + name);
}
export function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error("Export failed"))),
      "image/png",
    ),
  );
}
export async function output(
  canvas: HTMLCanvasElement,
  name: string,
  share = false,
) {
  try {
    const blob = await png(canvas),
      file = new File([blob], name + ".png", { type: "image/png" });
    if (share) {
      try {
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: name });
          return;
        }
      } catch (error) {
        // Dismissing the share sheet is intentional. Other failures can use the PNG.
        if ((error as Error)?.name === "AbortError") return;
      }
    }
    download(blob, file.name);
    if (share)
      notice("Native sharing unavailable. Your PNG is ready to share.");
  } catch (e) {
    if ((e as Error).name !== "AbortError")
      notice("Could not export. Try the download again.");
  }
}
export function surface(w: number, h: number, bg: string) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  return c;
}
export async function photo(src: string) {
  const im = new Image();
  im.src = src;
  await im.decode();
  return im;
}
export async function readPhoto(file: File) {
  if (!file.type.startsWith("image/") || file.size > 25000000)
    throw Error("Choose an image under 25 MB.");
  const url = URL.createObjectURL(file);
  try {
    const im = await photo(url),
      scale = Math.min(1, 1800 / Math.max(im.width, im.height)),
      c = surface(im.width * scale, im.height * scale, "#fff");
    c.drawImage(im, 0, 0, c.canvas.width, c.canvas.height);
    return c.canvas.toDataURL("image/jpeg", 0.91);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function cover(
  c: CanvasRenderingContext2D,
  im: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const f = Math.max(w / im.width, h / im.height);
  c.drawImage(
    im,
    (im.width - w / f) / 2,
    (im.height - h / f) / 2,
    w / f,
    h / f,
    x,
    y,
    w,
    h,
  );
}
export function lines(c: CanvasRenderingContext2D, s: string, w: number) {
  const rows: string[] = [];
  for (const paragraph of s.split("\n")) {
    let line = "";
    for (const piece of paragraph.split(/(\s+)/)) {
      if (c.measureText(line + piece).width > w && line) {
        rows.push(line.trimEnd());
        line = "";
      }
      for (const char of piece) {
        if (c.measureText(line + char).width > w) {
          rows.push(line);
          line = "";
        }
        line += char;
      }
    }
    rows.push(line.trimEnd());
  }
  return rows;
}
export const serif = '"Cormorant Garamond Variable",Georgia',
  sans = '"DM Sans Variable",sans-serif';
export async function pdf(title: string, sections: string[][]) {
  try {
    const { jsPDF } = await import("jspdf");
    await document.fonts.ready;
    const doc = new jsPDF(),
      w = 1488,
      h = 2105;
    let page = 0,
      y = 0;
    function fresh() {
      const c = surface(w, h, "#fcf8f0");
      page++;
      c.strokeStyle = "#bc965d";
      c.lineWidth = 2;
      c.strokeRect(54, 54, w - 108, h - 108);
      c.fillStyle = "#886630";
      c.font = "600 26px " + sans;
      c.fillText("✦   H E L L O   2 0 2 7", 124, 153);
      c.fillText(String(page).padStart(2, "0"), 1290, 153);
      c.fillStyle = "#271d37";
      c.font = "600 82px " + serif;
      c.fillText(title, 120, 290, w - 240);
      y = 385;
      return c;
    }
    let c = fresh();
    function finish() {
      if (page > 1) doc.addPage();
      doc.addImage(
        c.canvas.toDataURL("image/jpeg", 0.94),
        "JPEG",
        0,
        0,
        210,
        297,
      );
    }
    for (const [head, body] of sections) {
      if (y > h - 290) {
        finish();
        c = fresh();
      }
      c.fillStyle = "#664777";
      c.font = "600 40px " + sans;
      c.fillText(head, 124, y, w - 248);
      y += 66;
      c.font = "38px " + sans;
      for (const row of lines(c, body, w - 248)) {
        if (y > h - 145) {
          finish();
          c = fresh();
          c.font = "38px " + sans;
        }
        c.fillStyle = "#332941";
        c.fillText(row, 124, y);
        y += 55;
      }
      y += 55;
    }
    finish();
    download(doc.output("blob"), title + ".pdf");
  } catch {
    notice("PDF unavailable. Check your connection and retry.");
  }
}
