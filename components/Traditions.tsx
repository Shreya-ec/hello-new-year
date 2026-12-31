"use client";
import { cardLinks } from "@/lib/shareLinks";
import { insight } from "@/lib/insights";
import { ShareButton } from "@/components/ShareButton";
import { scrollScene } from "@/lib/parallax";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { collectionSource, traditions } from "@/lib/traditions";
import styles from "./Traditions.module.css";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  ArrowUpRight,
} from "lucide-react";
import {
  decorations,
  cornerArt,
  tileUrl,
  type Story,
} from "@/lib/traditionArt";
import { download } from "@/lib/export";
import dynamic from "next/dynamic";
import Link from "next/link";
import { exploreTabs } from "@/lib/navigation";
import { enterOnce, useInView } from "./useInView";

const TraditionGlobe = dynamic(() => import("./TraditionGlobe"));
const highlights = traditions.filter((story) =>
  ["Spain", "Colombia", "Japan"].includes(story.country),
);

function Art({
  motif,
  bottom = false,
}: {
  motif: Story["motif"];
  bottom?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={styles.art}
      data-bottom={bottom || undefined}
    >
      {cornerArt(motif, bottom).map(({ id, x, y, w, rotation, number }, i) => (
        <span
          key={i}
          style={
            {
              left: x + "%",
              top: y + "cqi",
              width: w + "%",
              "--tilt": rotation + "deg",
              "--cutout": `url(${tileUrl(id)})`,
            } as CSSProperties
          }
        >
          {number && <b>{number}</b>}
        </span>
      ))}
    </div>
  );
}

function CardActions({ story }: { story: Story }) {
  const row = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File>();
  const [failed, setFailed] = useState(false);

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
          <ShareButton
            link={cardLinks.tradition(story.country)}
            story
            file={file}
          />
          <button
            type="button"
            disabled={!file}
            onClick={() => file && download(file, file.name)}
          >
            <Download aria-hidden size={16} />
            <span>Download</span>
          </button>
        </>
      )}
    </div>
  );
}

export default function Traditions({
  index,
  choose,
  preview = false,
}: {
  preview?: boolean;
  index: number;
  choose: (n: number) => void;
}) {
  const list = preview ? highlights : traditions;
  const Heading = preview ? "h2" : "h1";
  const Title = preview ? "h3" : "h2";
  const [globe, visible] = useInView();
  const story = list[index];
  const strip = useRef<HTMLOListElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const count = list.length;
  function select(i: number) {
    insight("tradition", traditions.indexOf(list[i]));
    choose(i);
  }
  const move = (n: number) => select((index + n + count) % count);
  useEffect(() => {
    const row = strip.current;
    if (!row) return;
    const selected = row.children[index] as HTMLElement;
    const align = () => {
      const left =
        selected.offsetLeft + (selected.offsetWidth - row.clientWidth) / 2;
      row.scrollTo({
        left,
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
      });
    };
    const observer = new ResizeObserver(align);
    observer.observe(row);
    return () => observer.disconnect();
  }, [index]);

  return (
    <section
      {...scrollScene}
      id={preview ? "traditions" : undefined}
      className={styles.gallery}
      aria-label={preview ? "Celebrate" : "New Year traditions"}
      tabIndex={preview ? -1 : undefined}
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
        select(i);
        if (strip.current?.contains(e.target as Node))
          strip.current.children[i].querySelector("button")?.focus({
            preventScroll: true,
          });
      }}
    >
      <div className={styles.stage} data-depth={preview ? undefined : "sky"}>
        {preview ? (
          <div className="worldIntro">
            <p className="chapterName">Celebrate</p>
            <p>
              Around the <em>world</em>
            </p>
          </div>
        ) : (
          <p className={styles.label}>New Year Around the World</p>
        )}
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
            <div ref={globe} className={styles.globe}>
              {visible && (
                <TraditionGlobe country={story.country} preview={preview} />
              )}
            </div>
            <div className={styles.selectCountry}>
              <Heading>
                <span className="sr-only">New Year traditions in </span>
                {story.country}
              </Heading>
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
              {!preview && <p>Swipe the globe or pick a stamp.</p>}
            </div>
          </div>
          <div className={styles.feature}>
            <div aria-live="polite" aria-atomic="true">
              <article
                key={story.country}
                className={styles.poster}
                ref={enterOnce}
                data-motif={story.motif}
                style={{ "--tint": story.paper } as CSSProperties}
              >
                {(!preview || visible) && <Art motif={story.motif} />}
                <div className={styles.copy}>
                  <span className="sr-only">{story.country}</span>
                  <Title>{story.title}</Title>
                  <p>{story.story}</p>
                </div>
                {(!preview || visible) && <Art motif={story.motif} bottom />}
              </article>
            </div>
            {!preview && (
              <>
                <CardActions key={story.country} story={story} />
                <a
                  className={styles.source}
                  href={story.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={story.country + " source, " + story.source}
                >
                  Source · {story.source} <ArrowUpRight size={15} aria-hidden />
                </a>
              </>
            )}
          </div>
        </div>
        {!preview && (
          <div role="group" aria-label="Choose a country">
            <ol
              className={styles.strip + " " + styles.hanging}
              style={{ "--count": count } as CSSProperties}
              ref={strip}
            >
              {list.map((t, i) => {
                const tile = decorations(t.motif, false)[0].id;
                // Height of the quadratic cord at the centre of this stamp.
                const x = (i + 0.5) / count;
                return (
                  <li
                    key={t.country}
                    style={
                      {
                        "--drop": 2 + 112 * x * (1 - x) + "px",
                      } as CSSProperties
                    }
                  >
                    <button
                      aria-pressed={i === index}
                      onClick={() => select(i)}
                    >
                      <span
                        className={styles.stamp + " stamp"}
                        style={{ backgroundColor: t.paper }}
                      >
                        {/* All ten stamps share a file. Decode offscreen crops too
                            so a fast horizontal swipe never reveals empty paper. */}
                        <picture>
                          <source
                            type="image/avif"
                            srcSet="/traditions/stamps-512.avif"
                          />
                          <img
                            loading="eager"
                            width="512"
                            height="512"
                            alt=""
                            src="/traditions/stamps-512.webp"
                            style={{
                              transform:
                                "translate(" +
                                -25 * (tile % 4) +
                                "%," +
                                -25 * Math.floor(tile / 4) +
                                "%)",
                            }}
                          />
                        </picture>
                      </span>
                      {t.country}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        {preview && (
          <Link
            prefetch={false}
            className={"btn " + styles.more}
            href={
              exploreTabs[0].href +
              (index ? "-" + story.country.toLowerCase() : "")
            }
          >
            Explore all {traditions.length} traditions{" "}
            <ArrowUpRight aria-hidden size={16} />
          </Link>
        )}
      </div>
      {!preview && (
        <p className={styles.credit}>
          <a href={collectionSource} target="_blank" rel="noreferrer">
            Traditions via Brut
          </a>
        </p>
      )}
    </section>
  );
}
