"use client";
import { cardLinks } from "@/lib/shareLinks";
import { ShareButton } from "@/components/ShareButton";
import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { photo, output, serif, sans } from "@/lib/export";
import { drawStory, storyPages, script } from "@/lib/leaveStory";

export default function LeaveStory({ items }: { items: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [index, show] = useState(0);
  const [art, setArt] = useState<{
    pages: ReturnType<typeof storyPages>;
    sky: HTMLImageElement | null;
  }>();
  const [error, fail] = useState(false);
  useEffect(() => {
    let active = true;
    async function prepare() {
      const [sky] = await Promise.all([
        photo("/sky.webp").catch(() => null),
        ...["600 78px " + serif, "500 46px " + sans, "108px " + script].map(
          (font) => document.fonts.load(font).catch(() => null),
        ),
      ]);
      if (!active) return;
      const context = canvas.current!.getContext("2d")!;
      setArt({ sky, pages: storyPages(context, items) });
    }
    prepare().catch(() => {
      if (active) fail(true);
    });
    return () => {
      active = false;
    };
  }, [items]);
  useEffect(() => {
    if (art)
      drawStory(canvas.current!.getContext("2d")!, art.pages[index], art.sky);
  }, [art, index]);
  const total = art?.pages.length ?? 1;
  const name = "Leaving-it-in-2026" + (total > 1 ? "-" + (index + 1) : "");
  if (error)
    return (
      <p role="alert">The card couldn’t load. Edit your list and try again.</p>
    );
  return (
    <div className="storyPreview">
      <canvas
        width={1080}
        height={1920}
        ref={canvas}
        role="img"
        aria-label={
          "Things I’m not carrying into 2027. " +
          (art?.pages[index].items
            .map((item) => item.rows.join(" "))
            .join(". ") ?? "Preparing your card")
        }
      />
      {total > 1 && (
        <div className="storyPages">
          <button
            className="under"
            disabled={!index}
            onClick={() => show(index - 1)}
          >
            Previous
          </button>
          <span aria-live="polite">
            Card {index + 1} of {total}
          </span>
          <button
            className="under"
            disabled={index === total - 1}
            onClick={() => show(index + 1)}
          >
            Next
          </button>
        </div>
      )}
      <div className="actions">
        <ShareButton
          link={cardLinks.leave}
          story
          className="btn"
          canvas={canvas}
          name={name}
          disabled={!art}
        />
        <button
          className="btn alt"
          disabled={!art}
          onClick={() => output(canvas.current!, name)}
        >
          <Download aria-hidden />
          Download PNG
        </button>
      </div>
      <p>
        {total > 1 && "Save each card separately. "}Choose Instagram Stories if
        it appears in your share menu, or add the downloaded PNG to your Story.
      </p>
    </div>
  );
}
