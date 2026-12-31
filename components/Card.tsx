"use client";
import type { ShareLink } from "@/lib/shareLinks";
import { ShareButton } from "@/components/ShareButton";
import { CopyText } from "@/components/CopyText";
import { useEffect, useState, useRef } from "react";
import { Download } from "lucide-react";
import { output, png, lines, photo, serif, sans } from "@/lib/export";
import { devanagari, drawGreeting, greetingFonts } from "@/lib/greetingLayouts";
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
  shareLink,
  hindi = false,
  whatsapp = false,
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
  shareLink?: ShareLink;
  hindi?: boolean;
  whatsapp?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [ready, set] = useState(false);
  const [shareFile, setShareFile] = useState<File>();
  const content = recipient ? recipient + ",\n\n" + body : body;
  useEffect(() => {
    let active = true;
    set(false);
    setShareFile(undefined);
    async function paint() {
      const design = designs[theme];
      const im = back ? await photo(artwork ?? design.photo) : null;

      await Promise.all([
        document.fonts.load("600 80px " + serif),
        document.fonts.load("45px " + sans),
        ...(hindi || /\p{Script=Devanagari}/u.test(body + recipient + foot)
          ? [
              document.fonts
                .load("500 64px " + devanagari, "शुभ नववर्ष")
                .catch(() => []),
            ]
          : []),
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
        drawGreeting(c, {
          theme,
          paper,
          font,
          decor,
          body,
          recipient,
          foot,
          hindi,
        });
        // Prepare the file before the tap so the share sheet opens within the user gesture.
        if (whatsapp) {
          const image = await png(ref.current).catch(() => null);
          if (!active) return;
          if (image)
            setShareFile(
              new File([image], "Hello-2027.png", { type: "image/png" }),
            );
        }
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
  }, [
    title,
    body,
    theme,
    font,
    decor,
    back,
    artwork,
    foot,
    paper,
    recipient,
    hindi,
    whatsapp,
  ]);
  return (
    <div className="stack justify-items-center" aria-busy={!ready}>
      <canvas
        className="w-full max-w-[390px] shadow-xl"
        width="1200"
        height="1500"
        ref={ref}
        lang={hindi ? "hi" : undefined}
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
          <span>
            Download<span className="pngSuffix"> PNG</span>
          </span>
        </button>
        {shareLink && (
          <>
            <ShareButton
              link={shareLink}
              className="btn alt"
              {...(shareFile
                ? { file: shareFile }
                : { canvas: ref, name: "Hello-2027" })}
              disabled={!ready}
            />
            <CopyText text={[title, content, foot].join("\n")} />
          </>
        )}
      </div>
      {whatsapp && (
        <p className="whatsappHint">
          Tap <strong>Share</strong> and choose WhatsApp.
        </p>
      )}
    </div>
  );
}
