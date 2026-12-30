"use client";
import { ActivityMenu } from "@/components/ActivityMenu";
import { enterOnce } from "@/components/useInView";
import { scrollScene } from "@/lib/parallax";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark } from "lucide-react";
import { activities } from "@/lib/navigation";
import { muse } from "@/components/Choices";
import s from "./rewind.module.css";

const book = activities.wrapped.href;
const holi = "/holi-nandgaon.webp";

export function RewindCover({
  home = false,
  firstPhoto,
  started = false,
  hasRecap = false,
  hasJournal = false,
}: {
  home?: boolean;
  firstPhoto?: string;
  started?: boolean;
  hasRecap?: boolean;
  hasJournal?: boolean;
}) {
  const [failedPhoto, setFailedPhoto] = useState<string>();
  const picture = firstPhoto !== failedPhoto ? firstPhoto : undefined;
  const album = (
    <div {...scrollScene} className={s.art} aria-hidden="true">
      <div ref={enterOnce} className={s.album} data-depth="near">
        <span>JAN — DEC</span>
        <div className={s.backPrint} data-depth="far">
          <img loading="lazy" src={picture ? holi : muse(144)} alt="" />
        </div>
        <figure data-depth="paper">
          <img
            loading="lazy"
            src={picture || holi}
            onError={picture ? () => setFailedPhoto(picture) : undefined}
            alt=""
          />
          <figcaption>
            {picture ? "From my album" : "Holi, Nandgaon"}
          </figcaption>
        </figure>
        <b>2026</b>
      </div>
    </div>
  );
  if (home) {
    return (
      <div className={s.choices}>
        <p className={s.kicker}>Reflect</p>
        <div className={s.pair}>
          <div>
            {album}
            <h2>
              Rewind <em>2026</em>
            </h2>
            <p>Three questions. One shareable recap.</p>
            <Link className="btn" href={book + "/#quick"} prefetch={false}>
              Revisit my year <ArrowRight aria-hidden />
            </Link>
          </div>
          <div
            className={s.releasePage}
            role="group"
            aria-labelledby="leave-title"
          >
            <div ref={enterOnce} className={s.paperArt} aria-hidden="true">
              <div className={s.fragment}>
                <span>Overthinking</span>
                <span>Always saying yes</span>
                <span>Chasing perfection</span>
              </div>
            </div>
            <h2 id="leave-title">
              Leave It in <em>2026</em>
            </h2>
            <p>What are you ready to let go of?</p>
            <Link
              href={activities.leave.href}
              id="leave-behind"
              prefetch={false}
              className="btn alt"
            >
              Let it go <ArrowRight aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={s.desk + " " + s.albumDesk}>
      <div className={s.cover}>
        {album}
        <div className={s.invite}>
          <p className={s.kicker}>Three questions or six chapters</p>
          <h1>
            Rewind <em>2026</em>
          </h1>
          <p>
            Which moment would you live twice? Remember the people, the
            surprises and the little things you’re grateful for.
          </p>
          <div className="actions">
            <Link className="btn" prefetch={false} href={book + "/#quick"}>
              Quick Rewind <ArrowRight aria-hidden />
            </Link>
            <Link className="under" prefetch={false} href={book}>
              {started ? "Resume my book" : "Turn the first page"}{" "}
              <ArrowRight aria-hidden />
            </Link>
            {hasRecap && (
              <Link className="under" href={book + "/#recap"}>
                See my recap
              </Link>
            )}
          </div>

          <small>
            <Bookmark size={15} aria-hidden />{" "}
            {started
              ? "Your place is kept in this browser."
              : "You can save your place in this browser."}
          </small>
          <ActivityMenu area="reflect" hasJournal={hasJournal} />
        </div>
      </div>
    </div>
  );
}
