"use client";
import { useEffect, useRef, useState } from "react";
import { collectionSource, traditions } from "@/lib/traditions";
import styles from "./Traditions.module.css";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Share2,
  ArrowUpRight,
} from "lucide-react";
import { decorations, tileUrl, type Story } from "@/lib/traditionArt";
import { download } from "@/lib/export";
import TraditionGlobe from "./TraditionGlobe";
import { notice } from "@/lib/storage";

function Art({
  motif,
  bottom = false,
}: {
  motif: Story["motif"];
  bottom?: boolean;
}) {
  return (
    <div aria-hidden="true" className={styles.art}>
      {decorations(motif, bottom).map(
        ({ id, x, y, w, rotation, number }, i) => (
          <span
            key={i}
            style={{
              left: x + "%",
              top: y + "%",
              width: (motif === "grapes" ? w * 0.92 : w) + "%",
              transform: `translate(-50%,-50%) rotate(${rotation}deg)`,
              backgroundImage: `url(${tileUrl(id)})`,
            }}
          >
            {number && <b>{number}</b>}
          </span>
        ),
      )}
    </div>
  );
}

function CardActions({ story }: { story: Story }) {
  const row = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File>();
  const [failed, setFailed] = useState(false);
  const [sharing, setSharing] = useState(false);

  // Prepare only cards near the viewport. Sharing must start during the tap.
  useEffect(() => {
    if (file || failed) return;
    let active = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        import("@/lib/traditionStory")
          .then(({ traditionFile }) => traditionFile(story))
          .then(
            (image) => {
              if (active) setFile(image);
            },
            () => {
              if (active) setFailed(true);
            },
          );
      },
      { rootMargin: "240px" },
    );
    observer.observe(row.current!);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [story, file, failed]);

  async function share() {
    if (!file) return;
    setSharing(true);
    try {
      const data = { files: [file] };
      if (navigator.share && navigator.canShare?.(data)) {
        await navigator.share(data);
        return;
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
    } finally {
      setSharing(false);
    }
    download(file, file.name);
    notice("Add the downloaded image to your Instagram Story.");
  }

  return (
    <div
      ref={row}
      className={styles.actions}
      role="group"
      aria-label={story.title}
    >
      {failed ? (
        <button type="button" onClick={() => setFailed(false)}>
          Retry loading image
        </button>
      ) : (
        <>
          <button type="button" disabled={!file || sharing} onClick={share}>
            <Share2 aria-hidden size={16} />
            Share story
          </button>
          <button
            type="button"
            disabled={!file || sharing}
            onClick={() => file && download(file, file.name)}
          >
            <Download aria-hidden size={16} />
            Download
          </button>
        </>
      )}
    </div>
  );
}

export default function Traditions({
  index,
  choose,
}: {
  index: number;
  choose: (n: number) => void;
}) {
  const story = traditions[index];
  const strip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const count = traditions.length;
  const move = (n: number) => choose((index + n + count) % count);
  useEffect(() => {
    const row = strip.current!;
    const selected = row.children[index] as HTMLButtonElement;
    function align() {
      const left =
        selected.offsetLeft + (selected.offsetWidth - row.clientWidth) / 2;
      row.scrollTo({
        left,
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
    const observer = new ResizeObserver(align);
    observer.observe(row);
    return () => observer.disconnect();
  }, [index]);

  return (
    <section
      className={styles.gallery}
      aria-label="New Year traditions"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const i =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? count - 1
              : (index + (e.key === "ArrowLeft" ? -1 : 1) + count) % count;
        choose(i);
        if (strip.current?.contains(e.target as Node))
          (strip.current.children[i] as HTMLButtonElement).focus({
            preventScroll: true,
          });
      }}
    >
      <div className={styles.stage}>
        <div
          className={styles.spread}
          onPointerDown={(e) => {
            if (
              !e.isPrimary ||
              e.button !== 0 ||
              (e.target as Element).closest("a,button")
            )
              return;
            drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onPointerUp={(e) => {
            const start = drag.current;
            if (!start || start.id !== e.pointerId) return;
            drag.current = null;
            const dx = e.clientX - start.x;
            if (
              Math.abs(dx) > 36 &&
              Math.abs(dx) > Math.abs(e.clientY - start.y)
            )
              move(dx < 0 ? 1 : -1);
          }}
        >
          <div className={styles.compass}>
            <div className={styles.globe}>
              <TraditionGlobe country={story.country} />
            </div>
            <div className={styles.selectCountry}>
              <h1>
                <span className="sr-only">New Year traditions in </span>
                {story.country}
              </h1>
              <div className={styles.controls}>
                <button
                  aria-label="Previous destination"
                  onClick={() => move(-1)}
                >
                  <ChevronLeft aria-hidden />
                </button>
                <span>
                  {index + 1} of {count}
                </span>
                <button aria-label="Next destination" onClick={() => move(1)}>
                  <ChevronRight aria-hidden />
                </button>
              </div>
              <p>Swipe the globe or pick a stamp.</p>
            </div>
          </div>
          <div className={styles.feature}>
            <div aria-live="polite" aria-atomic="true">
              <article
                key={story.country}
                className={styles.poster}
                style={{ backgroundColor: story.paper, color: story.ink }}
              >
                <Art motif={story.motif} />
                <div className={styles.copy}>
                  <span className="sr-only">{story.country}</span>
                  <h2>{story.title}</h2>
                  <p>{story.story}</p>
                  <p className={styles.invite}>
                    <span>Try it</span>
                    {story.invite}
                  </p>
                </div>
                <Art motif={story.motif} bottom />
              </article>
            </div>
            <CardActions key={story.country} story={story} />
            <a
              className={styles.source}
              href={story.url}
              target="_blank"
              rel="noreferrer"
              aria-label={story.country + " source, " + story.source}
            >
              {story.source} <ArrowUpRight size={15} aria-hidden />
            </a>
          </div>
        </div>
        <div
          className={styles.strip}
          ref={strip}
          role="group"
          aria-label="Choose a country"
        >
          {traditions.map((t, i) => {
            const tile = decorations(t.motif, false)[0].id;
            return (
              <button
                key={t.country}
                aria-pressed={i === index}
                onClick={() => choose(i)}
              >
                <span
                  className={styles.stamp}
                  style={{ backgroundColor: t.paper }}
                >
                  <span
                    style={{
                      backgroundPosition:
                        ((tile % 4) * 100) / 3 +
                        "% " +
                        (Math.floor(tile / 4) * 100) / 3 +
                        "%",
                    }}
                  />
                </span>
                {t.country}
              </button>
            );
          })}
        </div>
      </div>
      <p className={styles.credit}>
        Inspired by{" "}
        <a href={collectionSource} target="_blank" rel="noreferrer">
          Brut’s collection of New Year traditions
        </a>
        . Globe outlines from{" "}
        <a
          href="https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/"
          target="_blank"
          rel="noreferrer"
        >
          Natural Earth
        </a>
        .
      </p>
    </section>
  );
}
