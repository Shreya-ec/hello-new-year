"use client";

import { useState } from "react";
import { useSelection } from "@/components/ReturnPlace";
import Link from "next/link";
import { ArrowRight, RefreshCw } from "lucide-react";
import { activities } from "@/lib/navigation";
import { paperStyle, sampleSlot } from "./wishPaper";
import { examples, JarArt } from "./JarArt";
import s from "./WishJarSpotlight.module.css";

export function WishJarSpotlight() {
  const [sample, setSample] = useSelection("jarSample", 5);
  const [draw, setDraw] = useState(0);
  const [slot, choose] = useState(0);
  const [last, remember] = useState<{ sample: number; slot: number } | null>(
    null,
  );
  return (
    <section
      id="wish-jar"
      className={s.spotlight}
      tabIndex={-1}
      aria-labelledby="jar-title"
    >
      <div className={s.layout}>
        <div className={s.title}>
          <p>A little love from your favourite people.</p>
          <h2 id="jar-title">
            Wish <em>Jar</em>
          </h2>
        </div>
        <button
          type="button"
          className={s.preview}
          onClick={(event) => {
            remember({ sample, slot });
            choose(sampleSlot(event.target, slot));
            setSample((sample + 1) % examples.length);
            setDraw((n) => n + 1);
          }}
          aria-label="Read another wish"
          aria-describedby="jar-sample"
        >
          <JarArt mode="sample" draw={draw} slot={slot} />
          <span className={s.stack}>
            {last && (
              <span
                key={"out" + draw}
                aria-hidden
                className={s.note}
                data-leaving=""
                style={paperStyle(last.slot)}
              >
                “{examples[last.sample]}”
              </span>
            )}
            <span id="jar-sample" aria-live="polite" aria-atomic="true">
              <span
                key={draw}
                className={s.note}
                data-drawn={draw || undefined}
                style={paperStyle(slot)}
              >
                “{examples[sample]}”
              </span>
            </span>
          </span>
          <span className={s.next}>
            <RefreshCw size={15} aria-hidden /> Read another wish
          </span>
        </button>
        <div className={s.invite}>
          <p>
            Send your friends a link. They’ll fill your jar with New Year wishes
            only you can open.
          </p>
          <Link className="btn" prefetch={false} href={activities.wishes.href}>
            Open Wish Jar <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
