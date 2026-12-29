"use client";
import { insight } from "@/lib/insights";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Share2 } from "lucide-react";
import { download } from "@/lib/export";
import { renderCollection, type StorySlide } from "@/lib/wishStory";
import { shareFiles } from "@/components/ShareButton";
import s from "./friendsJar.module.css";

export function WishStory({ messages }: { messages: string[] }) {
  const [slides, setSlides] = useState<StorySlide[]>([]);
  const [index, choose] = useState(0);
  const [failed, fail] = useState(false);
  const [progress, report] = useState("");
  const [hint, explain] = useState("");
  const [busy, wait] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const current = slides[index];
  const multiple = slides.length > 1;
  useEffect(() => {
    if (failed) return;
    const controller = new AbortController();
    renderCollection(messages, controller.signal, (done, total) =>
      report("Preparing your Story · " + done + " of " + total),
    )
      .then((pages) => {
        if (!controller.signal.aborted) setSlides(pages);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [messages, failed]);

  useEffect(() => {
    if (!current || !image.current) return;
    const url = URL.createObjectURL(current.file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [current]);

  async function share() {
    wait(true);
    if (!(await shareFiles(slides.map((slide) => slide.file)))) {
      explain(
        multiple
          ? "Download and unzip the collection, then select the numbered images together in Instagram Stories."
          : "Download the image, then choose it from your photos in Instagram Stories.",
      );
    }
    wait(false);
  }
  async function save() {
    if (!multiple) return download(current.file, current.file.name);
    wait(true);
    try {
      const { zipSync } = await import("fflate");
      const entries: Record<string, Uint8Array> = {};
      for (const { file } of slides)
        entries[file.name] = new Uint8Array(await file.arrayBuffer());
      const zip = zipSync(entries, { level: 0 });
      download(
        new Blob([zip], { type: "application/zip" }),
        "Hello-2027-Wishes.zip",
      );
      explain(
        "Unzip the collection and select the numbered images in order in Instagram Stories.",
      );
    } catch {
      insight("exportFail");
      explain("Couldn’t save the collection. Please try again.");
    } finally {
      wait(false);
    }
  }
  if (failed)
    return (
      <p role="alert">
        Couldn’t prepare the Story.{" "}
        <button className="under" onClick={() => fail(false)}>
          Try again
        </button>
      </p>
    );
  if (!current) return <p role="status">{progress}</p>;
  return (
    <div className={s.story}>
      <img
        ref={image}
        width="1080"
        height="1920"
        alt={"Story preview. " + current.messages.join(" · ")}
      />
      {multiple && (
        <div className={s.pager}>
          <button
            className="icon"
            aria-label="Previous Story slide"
            disabled={!index}
            onClick={() => choose(index - 1)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {index + 1} of {slides.length}
          </span>
          <button
            className="icon"
            aria-label="Next Story slide"
            disabled={index === slides.length - 1}
            onClick={() => choose(index + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <p className={s.fine} role="status">
        {hint ||
          "All wishes are included, even unopened ones. Signatures are hidden. Check the text for names before sharing."}
      </p>
      <div className="actions justify-center">
        <button type="button" className="btn" disabled={busy} onClick={share}>
          <Share2 size={16} aria-hidden />
          Share {multiple ? "all slides" : "story"}
        </button>
        <button
          type="button"
          className="btn alt"
          disabled={busy}
          onClick={save}
        >
          <Download size={16} aria-hidden />
          Download{multiple ? " ZIP" : ""}
        </button>
      </div>
    </div>
  );
}
