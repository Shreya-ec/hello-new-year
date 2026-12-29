"use client";
import { ambientMotion } from "@/components/useInView";
import { scrollScene } from "@/lib/parallax";
import { memo, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Globe2, ArrowRight } from "lucide-react";
import { activities } from "@/lib/navigation";
import { MidnightFireworks } from "./MidnightFireworks";
import { Clock, useClock } from "@/components/Clock";
import { useProject } from "@/lib/storage";
import cities from "@/lib/cities.json";
import s from "./midnight.module.css";

const places = [
  ...cities,
  { city: "Auckland", zone: "Pacific/Auckland" },
  { city: "Los Angeles", zone: "America/Los_Angeles" },
  { city: "Honolulu", zone: "Pacific/Honolulu" },
].sort((a, b) => a.city.localeCompare(b.city, "en"));
const savedCity = {
  safeParse(value: unknown) {
    return {
      success: true as const,
      data: typeof value === "string" ? value : "",
    };
  },
};

const Sky = memo(function Sky({
  done,
  motion,
}: {
  done: boolean;
  motion: boolean;
}) {
  return (
    <div ref={ambientMotion} className={s.sky} data-depth="sky" aria-hidden>
      {motion && (
        <>
          {!done && <i className={s.meteor} />}
          <div className={s.stars + " starlight"}>
            {Array.from({ length: 16 }, (_, i) => (
              <b
                key={i}
                style={{
                  left:
                    (i % 2 === 0 ? 3 + ((i * 7) % 19) : 78 + ((i * 11) % 19)) +
                    "%",
                  top: 5 + ((i * 31) % 83) + "%",
                  animationDelay: -(i % 7) * 0.93 + "s",
                  fontSize: 10 + (i % 4) * 3,
                }}
              >
                ✦
              </b>
            ))}
          </div>
          {done && <MidnightFireworks />}
        </>
      )}
    </div>
  );
});

function LastTen({ seconds }: { seconds: number }) {
  return (
    <div
      className={s.dial}
      data-nosnippet=""
      role="timer"
      aria-label={seconds + (seconds === 1 ? " second left" : " seconds left")}
    >
      <svg
        viewBox="-110 -110 220 220"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
      >
        <circle r="98" opacity=".35" />
        <circle r="81" opacity=".22" strokeWidth=".7" />
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 6})`}
            d={i % 5 ? "M0 -92v3" : "M0 -93v8"}
            opacity={i % 5 ? 0.45 : 1}
          />
        ))}
        <circle
          r="98"
          transform="rotate(-90)"
          pathLength="10"
          strokeDasharray="10"
          strokeDashoffset={10 - seconds}
          strokeWidth="1.8"
        />
        <g transform={`rotate(${-seconds * 36})`} fill="currentColor">
          <path d="M0 -109 Q1 -99 9 -98 Q1 -97 0 -87 Q-1 -97 -9 -98 Q-1 -99 0 -109" />
        </g>
      </svg>
      <span key={seconds} aria-hidden="true">
        {seconds}
      </span>
    </div>
  );
}

export type Panel = "wish" | "card";

export function MidnightStage({
  actions,
  home = false,
  panel,
  close,
  children,
}: {
  actions?: (done: boolean) => ReactNode;
  home?: boolean;
  panel?: Panel | null;
  close?: () => void;
  children?: (city?: string) => ReactNode;
}) {
  const Heading = home ? "h2" : "h1";
  const [selection, saveCity, ready] = useProject(
    "midnight-city",
    savedCity,
    "",
  );
  const place = places.find((p) => p.city === selection);
  const zone = place?.zone;
  const clock = useClock(zone);
  const [motion, animate] = useState(false);
  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: clock.timeZone,
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
        timeZoneName: "short",
      }),
    [clock.timeZone],
  );
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => animate(!mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const live = ready && clock.now !== 0;
  const done = live && clock.done;
  const final = live && clock.finalSeconds;
  return (
    <div
      {...scrollScene}
      className={s.stage}
      data-panel={panel ?? undefined}
      data-phase={done ? "party" : final ? "ten" : "waiting"}
      data-motion={motion}
      onKeyDown={(e) => {
        if (panel && e.key === "Escape") close?.();
      }}
    >
      <Sky done={done} motion={motion} />
      <div className={s.composition}>
        <div className={s.center}>
          {!home && (
            <>
              <div className={s.location}>
                <Globe2 size={17} aria-hidden />
                <select
                  aria-label="Countdown city"
                  disabled={!ready}
                  value={place?.city ?? ""}
                  onChange={(e) => saveCity(e.target.value)}
                >
                  <option value="">My timezone</option>
                  {places.map((p) => (
                    <option key={p.city} value={p.city}>
                      {p.city}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden size={16} />
              </div>
              <div className={s.local} data-nosnippet="">
                {live ? formatter.format(clock.now) : "Local time"}
              </div>
            </>
          )}
          <div className={s.moment} data-final={final} data-done={done}>
            {!home && !done && !final && (
              <div className={s.eyeline}>
                <i aria-hidden />
                Countdown to 2027
                <i aria-hidden />
              </div>
            )}
            <Heading
              key={done ? "hello" : "until"}
              aria-live={home ? "polite" : undefined}
            >
              {done ? (
                <>
                  <span>Hello,</span> 2027
                </>
              ) : (
                <>
                  {home ? "Meet me at midnight." : "Until midnight"}
                  <span className="sr-only"> – New Year countdown to 2027</span>
                </>
              )}
            </Heading>
            {final ? (
              <LastTen seconds={Number(clock.digits[3])} />
            ) : home && done ? null : live ? (
              <Clock clock={clock} animate />
            ) : (
              <div className={s.wait} aria-label="Loading countdown" />
            )}
            <p className={s.line}>
              {done
                ? "Here’s to the people, places and firsts still waiting for you."
                : clock.finalSeconds
                  ? "Take a breath. Make a wish."
                  : home
                    ? "Wherever you are, let’s welcome the new year together."
                    : "One last wish before the year turns."}
            </p>
          </div>
          {done && (
            <Link
              href={activities.wishes.href}
              prefetch={false}
              className={s.openJar + " btn"}
            >
              Open my Wish Jar <ArrowRight size={18} aria-hidden />
            </Link>
          )}
          <div className={s.actions}>
            {home ? (
              <Link
                prefetch={false}
                href="/midnight"
                className={done ? "btn alt" : "btn"}
              >
                Celebrate with me <ArrowRight size={16} aria-hidden />
              </Link>
            ) : (
              actions?.(done)
            )}
          </div>
        </div>
        {children?.(place?.city)}
      </div>
    </div>
  );
}
