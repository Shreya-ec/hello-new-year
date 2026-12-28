"use client";
import { ActivityMenu } from "@/components/ActivityMenu";
import { scrollScene } from "@/lib/parallax";
import { useSelection } from "@/components/ReturnPlace";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Mail,
  Compass,
} from "lucide-react";
import { activities } from "@/lib/navigation";
import { muse } from "@/components/Choices";
import { styles, templates } from "./boardTemplates";
import { useInView } from "@/components/useInView";
import dynamic from "next/dynamic";
import { useRef, type ReactNode } from "react";
import s from "./create.module.css";

const Sample = dynamic(() => import("./boardArtwork").then((m) => m.Sample));

export function StudioPreview({
  home = false,
  children,
}: {
  home?: boolean;
  children?: ReactNode;
}) {
  const Heading = home ? "h2" : "h1";
  const Title = home ? "h3" : "h2";
  const [sheet, visible] = useInView();
  const [index, choose] = useSelection("template", 1);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const step = (delta: number) =>
    choose((index + delta + styles.length) % styles.length);
  const t = styles[index];
  const { vision, bucket, letter, greeting } = activities;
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
            {home ? "Create" : "Imagine 2027"}
          </p>
          <Heading>
            Vision Board <em>Studio</em>
          </Heading>
          <p>
            {home
              ? "What belongs in your 2027?"
              : "Pick a layout, then add your own photos."}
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
            {visible && <Sample template={t} size={900} />}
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
            Use this template <ArrowRight aria-hidden />
          </Link>
          <Link prefetch={false} className="under" href={vision.href}>
            Open the studio
          </Link>
          {!home && (
            <small>Save here or download as a wallpaper, Story or post.</small>
          )}
        </div>
      </section>
      <ActivityMenu area="createMenu" label="Cards, letters & more">
        <div className={home ? s.worktable + " " + s.samplers : s.worktable}>
          <p className={s.label}>More ways to create</p>
          <div className={s.paperPair}>
            <Link
              prefetch={false}
              className={s.tickets}
              href={bucket.href}
              aria-label={bucket.label}
            >
              <div aria-hidden>
                <img loading="lazy" src={muse(140)} alt="" />
                <span>
                  <Compass /> 2027
                  <br />
                  Take a night train
                  <br />
                  to the coast
                </span>
              </div>
              <Title>
                {bucket.label} <ArrowRight aria-hidden />
              </Title>
              <p>Make a list of firsts, big trips and tiny adventures.</p>
            </Link>
            <Link
              prefetch={false}
              className={s.post}
              href={letter.href}
              aria-label={letter.label}
            >
              <div aria-hidden>
                <Mail />
                <span>Dear future me,</span>
                <small>I hope you still remember…</small>
              </div>
              <Title>
                {letter.label} <ArrowRight aria-hidden />
              </Title>
              <p>Write something you’ll want to read a year from now.</p>
            </Link>
          </div>
          <Link
            prefetch={false}
            href={greeting.href}
            aria-label={greeting.label}
            className={s.greeting}
          >
            <div>
              <Title>
                {greeting.label} <ArrowRight aria-hidden />
              </Title>
              <p>
                Write the card you’d send to just one person. We’ll help with
                the first line.
              </p>
            </div>
            <div aria-hidden className={s.cards}>
              <b>
                ✦<br />A little magic
                <br />
                for 2027
              </b>
              <span>
                Happy New Year!
                <small>
                  More late nights
                  <br />
                  laughing with you.
                </small>
                ♡
              </span>
            </div>
          </Link>
          {children}
        </div>
      </ActivityMenu>
    </div>
  );
}
