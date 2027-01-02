"use client";
import { ActivityMenu } from "@/components/ActivityMenu";
import { scrollScene } from "@/lib/parallax";
import { useSelection } from "@/components/ReturnPlace";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { activities } from "@/lib/navigation";
import { styles, templates } from "./boardTemplates";
import { useInView } from "@/components/useInView";
import dynamic from "next/dynamic";
import { useRef } from "react";
import s from "./create.module.css";

const Sample = dynamic(() => import("./boardArtwork").then((m) => m.Sample));

export function StudioPreview({ home = false }: { home?: boolean }) {
  const Heading = home ? "h2" : "h1";
  const [sheet, visible] = useInView();
  const [index, choose] = useSelection("template", 1);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const step = (delta: number) =>
    choose((index + delta + styles.length) % styles.length);
  const t = styles[index];
  const { vision } = activities;
  return (
    <div className={s.room}>
      <section className={s.feature}>
        <div className={s.intro}>
          <p className={s.label}>
            {!home && (
              <span aria-hidden>
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(styles.length).padStart(2, "0")}
              </span>
            )}
            {home ? "January studio" : "Create"}
          </p>
          <Heading>
            Vision Board <em>Studio</em>
          </Heading>
          <p>
            {home
              ? "Choose a template and picture your year in photos and words."
              : "Arrange your photos, words and stickers into a collage."}
          </p>
        </div>
        <div {...scrollScene} className={s.easel}>
          <div
            ref={sheet}
            data-depth="paper"
            className={s.sheet}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.pointerType !== "touch") return;
              swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            }}
            onPointerCancel={() => {
              swipe.current = null;
            }}
            onPointerUp={(e) => {
              const start = swipe.current;
              swipe.current = null;
              if (!start || start.id !== e.pointerId) return;
              const dx = e.clientX - start.x;
              if (
                Math.abs(dx) > Math.max(36, Math.abs(e.clientY - start.y) * 1.4)
              )
                step(dx < 0 ? 1 : -1);
            }}
          >
            {visible && <Sample template={t} size={900} layered />}
          </div>
          <div
            className={s.carousel}
            role="group"
            aria-label="Preview a template"
          >
            <button aria-label="Previous template" onClick={() => step(-1)}>
              <ChevronLeft aria-hidden />
            </button>
            <span aria-live="polite">{templates[t]}</span>
            <button aria-label="Next template" onClick={() => step(1)}>
              <ChevronRight aria-hidden />
            </button>
          </div>
        </div>
        <div className={s.start}>
          <Link
            prefetch={false}
            className="btn"
            href={vision.href + "/#template-" + t}
          >
            Start creating <ArrowRight aria-hidden />
          </Link>
          {!home && (
            <Link prefetch={false} className="under" href={vision.href}>
              Browse all layouts
            </Link>
          )}
        </div>
      </section>
      <ActivityMenu area="create" home={home} />
    </div>
  );
}
