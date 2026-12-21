"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Leaf,
  Mail,
  Compass,
  Stars,
} from "lucide-react";
import { activities } from "@/lib/navigation";
import { muse } from "@/components/Choices";
import { Sample, styles, templates } from "./boardArtwork";
import { MiniPrint } from "./Goodies";
import s from "./create.module.css";

export function Create() {
  const [index, choose] = useState(1);
  const t = styles[index];
  const { vision, bucket, letter, greeting, goodies, reset } = activities;
  return (
    <div className={s.room}>
      <section className={s.feature}>
        <div className={s.intro}>
          <p className={s.label}>
            <Stars size={18} aria-hidden /> Create &nbsp; / &nbsp; Hello 2027
          </p>
          <h1>
            Vision Board <em>Studio</em>
          </h1>
          <p>
            What does your 2027 look like? Start with a mood, pin your favourite
            photos and add a few words to live by.
          </p>
        </div>
        <div className={s.easel}>
          <div className={s.sheet}>
            <Sample template={t} size={900} />
          </div>
          <div
            className={s.carousel}
            role="group"
            aria-label="Preview a template"
          >
            <button
              aria-label="Previous template"
              onClick={() =>
                choose((index + styles.length - 1) % styles.length)
              }
            >
              <ChevronLeft aria-hidden />
            </button>
            <span aria-live="polite">{templates[t]}</span>
            <button
              aria-label="Next template"
              onClick={() => choose((index + 1) % styles.length)}
            >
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
          <small>
            Save in this browser or download a wallpaper, Story or square post.
          </small>
        </div>
      </section>
      <div className={s.worktable}>
        <p className={s.label}>More ways to create</p>
        <div className={s.paperPair}>
          <Link
            prefetch={false}
            className={s.tickets}
            href={bucket.href}
            aria-label={bucket.label}
          >
            <div aria-hidden>
              <img src={muse(3)} alt="" />
              <span>
                <Compass /> 2027
                <br />
                Take a night train
                <br />
                to the coast
              </span>
            </div>
            <h2>
              {bucket.label} <ArrowRight aria-hidden />
            </h2>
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
            <h2>
              {letter.label} <ArrowRight aria-hidden />
            </h2>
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
            <h2>
              {greeting.label} <ArrowRight aria-hidden />
            </h2>
            <p>
              Send a little luck, an inside joke or a love note. Choose a wish
              and put it in your own words.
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
        <div className={s.bottomPair}>
          <Link
            prefetch={false}
            href={goodies.href}
            aria-label={goodies.label}
            className={s.goodies}
          >
            <div aria-hidden>
              <MiniPrint index={1} />
              <MiniPrint index={0} />
              <MiniPrint index={4} source={1} />
            </div>
            <h2>
              {goodies.label} <ArrowRight aria-hidden />
            </h2>
            <p>Pick up a wallpaper, a planner or a fresh calendar.</p>
          </Link>
          <Link
            prefetch={false}
            href={reset.href}
            aria-label={reset.label}
            className={s.reset}
          >
            <img src={muse(12)} alt="" />
            <div>
              <Leaf aria-hidden />
              <h2>
                {reset.label} <ArrowRight aria-hidden />
              </h2>
              <p>Ready for a breather? Make room for one small change.</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
