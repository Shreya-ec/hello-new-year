"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Dices } from "lucide-react";
import { activities, exploreTabs } from "@/lib/navigation";
import { wishSeeds } from "@/lib/wishSeeds";
import { traditions } from "@/lib/traditions";
import { Clock, useClock } from "./Clock";
import { Choices, muse, Result } from "./Choices";
import { Reveal } from "./UI";

const wishes = [
  {
    label: "More adventure",
    photo: 6,
    welcome:
      "Welcome, explorer. Where would you love to wake up on the first morning of 2027?",
    links: [
      ["Find a tradition", "#traditions"],
      ["Collect a trip", activities.bucket.href],
    ],
  },
  {
    label: "More connection",
    photo: 7,
    welcome:
      "Here’s to a fuller table. Who would you love to see across it more often?",
    links: [
      ["Plan a night together", exploreTabs[1].href],
      ["Send a greeting", activities.greeting.href],
    ],
  },
  {
    label: "More balance",
    photo: 9,
    welcome:
      "Welcome to a slower start. The first ten minutes of tomorrow are yours.",
    links: [
      ["Try a short reset", activities.reset.href],
      ["Remember a kindness", activities.thanks.href],
    ],
  },
  {
    label: "Personal growth",
    photo: 12,
    welcome:
      "Here’s to the person you’re becoming. What would you love to tell your December self?",
    links: [
      ["Write to December", activities.letter.href],
      ["Make a vision board", activities.vision.href],
    ],
  },
  {
    label: "More creativity",
    photo: 8,
    welcome:
      "Welcome, maker. Pick a colour you love and see where it takes you.",
    links: [
      ["Arrange my photos", activities.vision.href],
      ["Make a card", activities.greeting.href],
    ],
  },
  {
    label: "More fun",
    photo: 11,
    welcome:
      "Here’s to more inside jokes. Find the friend who always makes you laugh.",
    links: [
      ["Start a party game", activities.games.href],
      ["Pick a fortune", activities.fortune.href],
    ],
  },
] as const;

function Wishes() {
  const [mood, pick] = useState(-1);
  const chosen = wishes[mood];
  return (
    <section id="wishing" tabIndex={-1}>
      <div className="wrap wide">
        <div className="eyebrow">
          <b />
          Make a wish
          <b />
        </div>
        <h2>
          What are you wishing for in <em>2027?</em>
        </h2>
        <Choices
          labels={wishes.map((w) => w.label)}
          photos={wishes.map((w) => w.photo)}
          pick={(i) => pick(i === mood ? -1 : i)}
          value={mood}
          style="wishing"
        />
        <div aria-live="polite">
          {chosen && (
            <Result key={mood} focus={false}>
              <Reveal>
                <div className="forYou">
                  <h3>{chosen.welcome}</h3>
                  <div className="actions justify-center">
                    {chosen.links.map(([label, href]) => (
                      <Link
                        prefetch={false}
                        className="under"
                        href={href}
                        key={href}
                      >
                        {label} <ArrowUpRight size={16} aria-hidden />
                      </Link>
                    ))}
                    {wishSeeds[chosen.label] && (
                      <Link
                        prefetch={false}
                        className="under"
                        href={
                          activities.wishes.href +
                          "#wish=" +
                          encodeURIComponent(chosen.label)
                        }
                      >
                        Take to my Wish Jar{" "}
                        <ArrowUpRight size={16} aria-hidden />
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            </Result>
          )}
        </div>
        <a className="keepReading" href="#stories">
          {chosen ? "Keep exploring" : "Continue without choosing"}{" "}
          <ArrowDown size={17} aria-hidden />
        </a>
      </div>
    </section>
  );
}

function Rewind() {
  return (
    <section id="stories">
      <div className="wide wrap spread">
        <div className="prints" aria-hidden>
          <img src={muse(10)} alt="" loading="lazy" />
          <figure>
            <img src={muse(7)} alt="" loading="lazy" />
            <figcaption>One more time</figcaption>
          </figure>
          <svg
            viewBox="0 0 125 90"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2.2"
          >
            <path d="M7 73C47 71 89 30 62 26S31 78 111 14M96 16L114 10L111 29" />
          </svg>
        </div>
        <div className="chapter">
          <div className="eyebrow">A look back</div>
          <h2>
            Rewind <em>2026</em>
          </h2>
          <p>
            Which ordinary Tuesday would you live twice? Pick the people, places
            and little wins you want to remember. Turn them into a keepsake.
          </p>
          <Link prefetch={false} className="btn" href={activities.wrapped.href}>
            Begin Rewind 2026 <ArrowRight aria-hidden />
          </Link>
          <Link
            prefetch={false}
            className="under"
            id="leave-behind"
            href={activities.leave.href}
          >
            Leave something in 2026
          </Link>
        </div>
      </div>
    </section>
  );
}

const previews = [
  [activities.bucket, 6, "One place I’ll go"],
  [activities.letter, 14, "Dear December me…"],
  [activities.greeting, 11, "For someone I love"],
] as const;

function Imagine() {
  return (
    <section id="dream">
      <div className="wide wrap">
        <div className="spread">
          <div className="chapter">
            <div className="eyebrow">A look ahead</div>
            <h2>
              Imagine <em>2027</em>
            </h2>
            <p>
              Slow Sundays, a sunlit studio or a one-way ticket? Give the year
              you want a first draft in Vision Board Studio.
            </p>
            <Link
              prefetch={false}
              className="btn"
              href={activities.vision.href}
            >
              Create my vision board <ArrowRight aria-hidden />
            </Link>
          </div>
          <Link
            prefetch={false}
            className="montage"
            href={activities.vision.href}
            aria-label="Open Vision Board Studio"
          >
            {[3, 1, 2, 8].map((i) => (
              <img loading="lazy" key={i} src={muse(i)} alt="" />
            ))}
            <span>My 2027</span>
          </Link>
        </div>
        <div className="invitations">
          {previews.map(([activity, image, caption]) => (
            <Link
              prefetch={false}
              key={activity.href}
              aria-label={activity.label}
              href={activity.href}
            >
              <img src={muse(image)} alt="" loading="lazy" />
              <div>
                <span>{caption}</span>
                <h3>{activity.label}</h3>
              </div>
              <ArrowUpRight size={19} aria-hidden />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

// The first row of the existing traditions illustration sheet.
const stamps = { Spain: 0, Colombia: 1, Japan: 3 } as const;
function World() {
  return (
    <section id="traditions">
      <div className="wrap wide" id="world">
        <div className="eyebrow">
          <b />
          Midnight postcards
          <b />
        </div>
        <h2>
          Around the <em>World</em>
        </h2>
        <p>
          As midnight travels west, what will you be doing when it reaches you?
        </p>
        <ol className="postcards">
          {(["Japan", "Spain", "Colombia"] as const).map((country) => {
            const story = traditions.find((t) => t.country === country)!;
            return (
              <li key={country}>
                <div
                  className="stamp"
                  style={{ backgroundColor: story.paper, color: story.ink }}
                >
                  <span>
                    <picture>
                      <source
                        type="image/avif"
                        srcSet="/traditions/stamps-512.avif 512w, /traditions/stamps-1024.avif 1024w"
                        sizes="(max-width: 700px) 255px, min(33vw, 512px)"
                      />
                      <img
                        loading="lazy"
                        width="512"
                        height="512"
                        src="/traditions/stamps-512.webp"
                        srcSet="/traditions/stamps-512.webp 512w, /traditions/stamps-1024.webp 1024w"
                        sizes="(max-width: 700px) 255px, min(33vw, 512px)"
                        alt=""
                        style={{
                          transform:
                            "translateX(-" + stamps[country] * 25 + "%)",
                        }}
                      />
                    </picture>
                  </span>
                  {country}
                </div>
                <div>
                  <h3>{story.title}</h3>
                  <p>{story.story}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <Link prefetch={false} className="btn" href={exploreTabs[0].href}>
          Explore all {traditions.length} traditions <ArrowRight aria-hidden />
        </Link>
      </div>
    </section>
  );
}

const magic = [
  [activities.era, "Discover your 2027 era"],
  [activities.fortune, "Reveal your fortune"],
  [activities.games, "Play with friends"],
] as const;

function Emblem({ index }: { index: number }) {
  return (
    <svg
      className="emblem"
      aria-hidden
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <circle cx="60" cy="60" r="54" strokeDasharray="1 5.3" />
      <circle cx="60" cy="60" r="48" strokeWidth=".7" />
      {index === 0 ? (
        <>
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              d={i % 2 ? "M60 26V36" : "M60 17V35"}
              transform={"rotate(" + i * 11.25 + " 60 60)"}
            />
          ))}
          <circle cx="60" cy="60" r="21" />
          <path
            d="M60 44Q61 59 75 60Q61 61 60 76Q59 61 45 60Q59 59 60 44Z"
            fill="currentColor"
          />
        </>
      ) : index === 1 ? (
        <>
          <path d="M56 25A35 35 0 1 0 95 70A31 31 0 0 1 56 25Z" />
          <path d="M43 32Q17 74 66 91" strokeDasharray="1 3" />
          <path
            d="M75 27Q76 44 90 45Q76 46 75 63Q74 46 60 45Q74 44 75 27Z"
            fill="currentColor"
          />
          <path d="M89 52v10m-5-5h10M54 52v10m-5-5h10" />
        </>
      ) : (
        <Dices x="29" y="29" width="62" height="62" strokeWidth="0.8" />
      )}
    </svg>
  );
}

function Magic() {
  return (
    <section id="play">
      <div className="wrap">
        <h2>
          A little <em>magic</em>
        </h2>
        <p>Pick a card and see what the new year has in store.</p>
        <div className="tarot">
          {magic.map(([activity, label], i) => (
            <Link prefetch={false} key={activity.href} href={activity.href}>
              <span aria-hidden>✦</span>
              <Emblem index={i} />
              <strong>{label}</strong>
              <span aria-hidden>✦</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Midnight() {
  const clock = useClock();
  return (
    <section className="night" id="celebrate">
      <div className="eyebrow">
        <b />
        {clock.done ? "A fresh start" : "December 31"}
        <b />
      </div>
      <h2>
        {clock.done ? (
          "Hello, 2027"
        ) : (
          <>
            Meet me at <em>midnight</em>
          </>
        )}
      </h2>
      <p>
        {clock.done
          ? "Take a breath. The first page is yours."
          : "Think of the person you want to call when the clock strikes twelve."}
      </p>
      <Clock clock={clock} />
      <Link prefetch={false} href="/midnight" className="btn">
        {clock.done ? "Celebrate together" : "Enter Midnight"}{" "}
        <ArrowRight aria-hidden />
      </Link>
    </section>
  );
}

export default function Journey() {
  return (
    <div className="journey">
      <Wishes />
      <Rewind />
      <Imagine />
      <World />
      <Magic />
      <Midnight />
    </div>
  );
}
