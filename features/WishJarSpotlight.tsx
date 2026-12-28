"use client";

import { useSelection } from "@/components/ReturnPlace";
import Link from "next/link";
import { ArrowRight, RefreshCw } from "lucide-react";
import { activities } from "@/lib/navigation";
import { examples, JarArt } from "./JarArt";
import s from "./WishJarSpotlight.module.css";

export function WishJarSpotlight() {
  const [sample, setSample] = useSelection("jarSample", 5);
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
          onClick={() => setSample((sample + 1) % examples.length)}
          aria-label="Read another wish"
          aria-describedby="jar-sample"
        >
          <JarArt mode="sample" />
          <span
            id="jar-sample"
            className={s.note}
            aria-live="polite"
            aria-atomic="true"
          >
            <span key={sample}>“{examples[sample]}”</span>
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
