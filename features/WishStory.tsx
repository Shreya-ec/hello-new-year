"use client";
import { insight } from "@/lib/insights";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Share2 } from "lucide-react";
import { download } from "@/lib/export";
import {
  groupWishes,
  renderCollection,
  type StorySlide,
} from "@/lib/wishStory";
import { cardLinks } from "@/lib/shareLinks";
import { ShareCaption, shareFiles } from "@/components/ShareButton";
import s from "./friendsJar.module.css";

export function WishStory({ messages }: { messages: string[] }) {
  const [split, setSplit] = useState(false);
  const canSplit = groupWishes(messages).length > 1;
  return (
    <>
      {canSplit && (
        <div className={s.formats} role="group" aria-label="Story layout">
          <button aria-pressed={!split} onClick={() => setSplit(false)}>
            One image
          </button>
          <button aria-pressed={split} onClick={() => setSplit(true)}>
            Larger text slides
          </button>
        </div>
      )}
      <StoryPreview
        key={split ? "slides" : "image"}
        messages={messages}
        split={split}
      />
    </>
  );
}

function StoryPreview({
  messages,
  split,
}: {
  messages: string[];
  split: boolean;
}) {
  const [slides, setSlides] = useState<StorySlide[]>([]);
  const [index, choose] = useState(0);
  const [failed, fail] = useState(false);
  const [progress, report] = useState("");
  const [hint, explain] = useState("");
  const [showCaption, setCaption] = useState(false);
  const [busy, wait] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  const current = slides[index];
  const multiple = slides.length > 1;
  useEffect(() => {
    if (failed) return;
    const controller = new AbortController();
    renderCollection(
      messages,
      controller.signal,
      (done, total) =>
        report(
          total === 1
            ? "Preparing your Story…"
            : "Preparing your Story · " + done + " of " + total,
        ),
      split,
    )
      .then((pages) => {
        if (!controller.signal.aborted) setSlides(pages);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [messages, failed, split]);

  useEffect(() => {
    if (!current || !image.current) return;
    const url = URL.createObjectURL(current.file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [current]);

  async function share() {
    wait(true);
    const result = await shareFiles(
      slides.map((slide) => slide.file),
      cardLinks.jar,
    );
    setCaption(result === "manual" || result === "imageOnly");
    if (result === "manual") {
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
          (messages.length === 1
            ? "Only this wish is included. The signature is hidden. Check the text for names before sharing."
            : "Includes unopened wishes. Signatures are hidden. Check for names before sharing.")}
      </p>
      {showCaption && <ShareCaption link={cardLinks.jar} />}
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
