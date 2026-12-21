"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Globe2,
  LockKeyhole,
  Mail,
  Sparkles,
  Stars,
  X,
} from "lucide-react";
import { Clock, useClock } from "@/components/Clock";
import dynamic from "next/dynamic";
import { Entry, Loading } from "@/components/UI";
import { activities } from "@/lib/navigation";
import { useProject } from "@/lib/storage";
import cities from "@/lib/cities.json";
import { useMidnightDrafts } from "./midnightDraft";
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
    <div className={s.sky} aria-hidden>
      {motion && (
        <>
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
          {done && (
            <div className={s.finale + " celebrate"}>
              {[0, 1, 2].map((n) => (
                <svg
                  key={n}
                  viewBox="-110 -110 220 220"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <g key={i} transform={`rotate(${i * 15})`}>
                      <path
                        d={i % 2 ? "M0 -22L0 -62" : "M0 -29L0 -86"}
                        strokeWidth={i % 2 ? 1.6 : 1}
                      />
                      <circle
                        cy={i % 2 ? -70 : -98}
                        r={i % 2 ? 1.4 : 2}
                        fill="currentColor"
                      />
                    </g>
                  ))}
                </svg>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
});

type Panel = "wish" | "card";

const CelebrationCard = dynamic(() => import("./CelebrationCard"), {
  loading: () => <Loading>Opening card…</Loading>,
});

export function Midnight() {
  const [selection, saveCity, ready] = useProject(
    "midnight-city",
    savedCity,
    "",
  );
  const place = places.find((p) => p.city === selection);
  const zone = place?.zone;
  const clock = useClock(zone);
  const { wish, signature, submit } = useMidnightDrafts();
  const [motion, animate] = useState(false);
  const [panel, show] = useState<Panel | null>(null);
  const drawer = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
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
  useEffect(() => {
    if (!panel) return;
    drawer.current?.focus({ preventScroll: true });
    drawer.current?.scrollIntoView({ block: "nearest" });
  }, [panel]);

  function close() {
    show(null);
    trigger.current?.focus();
  }
  function open(which: Panel, button: HTMLButtonElement) {
    trigger.current = button;
    if (panel === which) close();
    else show(which);
  }
  const live = ready && clock.now !== 0;
  const done = live && clock.done;
  return (
    <div
      className={s.stage}
      data-panel={panel ?? undefined}
      data-motion={motion}
      onKeyDown={(e) => {
        if (panel && e.key === "Escape") close();
      }}
    >
      <Sky done={done} motion={motion} />
      <div className={s.composition}>
        <div className={s.center}>
          <div className={s.settings}>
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
            <button
              className={"icon " + s.sparkles}
              aria-label="Animated stars"
              data-hint={motion ? "Hide animated stars" : "Show animated stars"}
              aria-pressed={motion}
              onClick={() => animate(!motion)}
            >
              <Sparkles aria-hidden fill={motion ? "currentColor" : "none"} />
            </button>
          </div>
          <p className={s.local}>
            {live ? formatter.format(clock.now) : "Local time"}
          </p>
          <div
            className={s.moment}
            data-final={live && clock.finalSeconds}
            data-done={done}
          >
            <div className={s.eyeline}>
              <i aria-hidden />
              {done ? "A thousand possibilities" : "Countdown to 2027"}
              <i aria-hidden />
            </div>
            <h1 key={done ? "hello" : "until"}>
              {done ? (
                "Hello, 2027"
              ) : (
                <>
                  Until midnight
                  <span className="sr-only"> – New Year countdown to 2027</span>
                </>
              )}
            </h1>
            {live ? (
              <Clock clock={clock} />
            ) : (
              <div className={s.wait} aria-label="Loading countdown" />
            )}
            <p className={s.line}>
              {done
                ? "Here’s to the people, places and firsts still waiting for you."
                : clock.finalSeconds
                  ? "Take a breath. Make a wish."
                  : "One last wish before the year turns."}
            </p>
          </div>
          <div className={s.actions}>
            <button
              className="btn"
              aria-expanded={panel === "wish"}
              onClick={(e) => open("wish", e.currentTarget)}
            >
              <Stars />
              Make a wish
            </button>
            <button
              className="btn alt"
              aria-expanded={panel === "card"}
              onClick={(e) => open("card", e.currentTarget)}
            >
              <Mail />
              Celebration card
            </button>
          </div>
        </div>
        {panel && (
          <section
            key={panel}
            className={s.drawer}
            tabIndex={-1}
            ref={drawer}
            aria-labelledby="midnight-panel"
          >
            <div className={s.title}>
              <h2 id="midnight-panel">
                {panel === "wish" ? "My midnight wish" : "Celebration card"}
              </h2>
              <button className="icon" aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {panel === "wish" ? (
              <>
                <p className={s.private}>
                  <LockKeyhole size={16} aria-hidden />
                  Add a wish to your private Wish Jar on this browser. Your card
                  won’t include it.
                </p>
                <Entry
                  label="Add a wish"
                  placeholder="I hope this is the year I…"
                  draft={wish}
                  add={submit}
                />
                <Link className={s.jar} href={activities.wishes.href}>
                  Visit my Wish Jar
                </Link>
              </>
            ) : (
              <CelebrationCard
                city={place?.city}
                name={signature.text}
                sign={signature.change}
              />
            )}
          </section>
        )}
      </div>
    </div>
  );
}
