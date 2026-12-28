"use client";
import { preload } from "react-dom";
import Link from "next/link";
import { activities } from "@/lib/navigation";
import { ChapterLink } from "./ChapterLink";
import { ArrowDown } from "lucide-react";
import { useClock, Clock } from "./Clock";
import PageTurn from "./PageTurn";

function Year({
  night = false,
  split = false,
}: {
  night?: boolean;
  split?: boolean;
}) {
  return (
    <div className="printedYear" aria-hidden="true">
      <span className="salute">{night || split ? "Hello" : "Goodbye"}</span>
      <b className="firstPair">20</b>
      {!split && <b className="lastPair">{night ? "27" : "26"}</b>}
    </div>
  );
}
function NewYear() {
  const clock = useClock();
  return (
    <div className="intro">
      <Year night />
      <div className="heroCopy">
        <h2>
          <span>A new year.</span> <br />
          <em>A thousand possibilities.</em>
        </h2>
        <p className="heroLead">
          Your little corner of the internet to dream, reflect and celebrate.
        </p>
        <div className="actions">
          <ChapterLink prefetch={false} className="btn" href="#stories">
            Let’s begin <ArrowDown aria-hidden />
          </ChapterLink>
          <Link
            prefetch={false}
            className="btn alt"
            href={activities.wishes.href}
          >
            Create a Wish Jar
          </Link>
        </div>
        <div className="count">
          {!clock.done && (
            <div className="eyebrow">
              <b />
              Countdown to 2027
              <b />
            </div>
          )}
          <Clock clock={clock} animate />
        </div>
      </div>
    </div>
  );
}

export default function Hero() {
  preload("/sky.webp", { as: "image", fetchPriority: "high" });
  return (
    <PageTurn
      front={(split) => (
        <div className="intro">
          <Year split={split} />
        </div>
      )}
      back={<NewYear />}
    />
  );
}
