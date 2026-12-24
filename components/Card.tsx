"use client";
import { CopyText } from "@/components/CopyText";
import { useEffect, useState, useRef } from "react";
import { Download, Share2 } from "lucide-react";
import { output, lines, photo, serif, sans } from "@/lib/export";
import { drawGreeting, greetingFonts } from "@/lib/greetingLayouts";
import { notice } from "@/lib/storage";
import { designs, drawTheme, signature } from "@/lib/greetingThemes";
export function Card({
  title,
  body,
  theme = 0,
  font = 0,
  decor = "✦",
  back = true,
  artwork,
  foot = "HELLO 2027",
  paper,
  recipient,
}: {
  title: string;
  body: string;
  theme?: number;
  font?: number;
  decor?: string;
  back?: boolean;
  artwork?: string;
  foot?: string;
  paper?: number;
  recipient?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [ready, set] = useState(false);
  const content = recipient ? recipient + ",\n\n" + body : body;
  useEffect(() => {
    let active = true;
    set(false);
    async function paint() {
      const design = designs[theme];
      const im = back ? await photo(artwork ?? design.photo) : null;

      await Promise.all([
        document.fonts.load("600 80px " + serif),
        document.fonts.load("45px " + sans),
        ...(paper === undefined
          ? []
          : greetingFonts.map((face) => document.fonts.load(face))),
      ]);
      if (!active || !ref.current) return;
      const c = ref.current.getContext("2d")!,
        { ink, accent } = design,
        face = [serif, sans, "Georgia"][font];
      drawTheme(c, theme, paper === signature, im);
      if (paper !== undefined) {
        drawGreeting(c, { theme, paper, font, decor, body, recipient, foot });
        set(true);
        return;
      }
      c.textAlign = "center";
      c.fillStyle = accent;
      c.font = "66px Georgia";
      c.fillText(decor, 600, 195);
      c.fillStyle = ink;
      c.font = "600 99px " + face;
      c.fillText(title, 600, 345, 940);
      let size = 57,
        rows: string[] = [];
      const message =
        body.split("\n").length > 22 ? body.replace(/\n+/g, "  ·  ") : body;
      do {
        size--;
        c.font = "500 " + size + "px " + (font === 0 ? sans : face);
        rows = lines(c, message, 940);
      } while (rows.length * size * 1.4 > 855 && size > 15);
      rows.forEach((line, i) =>
        c.fillText(
          line,
          600,
          825 + (i - (rows.length - 1) / 2) * size * 1.4,
          960,
        ),
      );
      c.fillStyle = accent;
      c.font = "600 34px " + sans;
      c.fillText(foot, 600, 1350, 960);
      set(true);
    }
    paint().catch(() =>
      notice("Could not render the preview. Please try again."),
    );
    return () => {
      active = false;
    };
  }, [title, body, theme, font, decor, back, artwork, foot, paper, recipient]);
  return (
    <div className="stack justify-items-center" aria-busy={!ready}>
      <canvas
        className="w-full max-w-[390px] shadow-xl"
        width="1200"
        height="1500"
        ref={ref}
        aria-label={title + " " + content + " " + foot}
        role="img"
        tabIndex={-1}
      />
      <div className="actions justify-center">
        <button
          className="btn"
          disabled={!ready}
          onClick={() => output(ref.current!, "Hello-2027")}
        >
          <Download />
          Download PNG
        </button>
        <button
          className="btn alt"
          disabled={!ready}
          onClick={() => output(ref.current!, "Hello-2027", true)}
        >
          <Share2 />
          Share
        </button>
        <CopyText text={[title, content, foot].join("\n")} />
      </div>
    </div>
  );
}
