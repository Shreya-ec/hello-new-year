"use client";
import { preload } from "react-dom";
import Link from "next/link";
import { activities } from "@/lib/navigation";
import { ChapterLink } from "./ChapterLink";
import { ArrowDown, ArrowUpRight } from "lucide-react";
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
  return (
    <div className="intro">
      <Year night />
      <div className="heroCopy">
        <h2>
          <span>A new year.</span> <br />
          <em>A thousand possibilities.</em>
        </h2>
        <p className="heroLead">
          Pick five photos to discover your era for the year ahead.
        </p>
        <div className="actions">
          <Link prefetch={false} className="btn" href={activities.era.href}>
            Take the Era Quiz <ArrowUpRight aria-hidden />
          </Link>
          <ChapterLink prefetch={false} className="btn alt" href="#dream">
            Vision Board <ArrowDown aria-hidden />
          </ChapterLink>
          <Link
            prefetch={false}
            className="btn alt"
            href={activities.bucket.href}
          >
            My Bucket List <ArrowUpRight aria-hidden />
          </Link>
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
