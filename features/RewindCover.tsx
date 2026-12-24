"use client";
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
  const Heading = home ? "h2" : "h1";
  const picture = firstPhoto !== failedPhoto ? firstPhoto : undefined;
  return (
    <div className={s.desk + " " + s.albumDesk}>
      <div className={s.cover}>
        <div className={s.art} aria-hidden="true">
          <div className={s.album}>
            <span>JAN — DEC</span>
            <div className={s.backPrint}>
              <img loading="lazy" src={picture ? holi : muse(144)} alt="" />
            </div>
            <figure>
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
        <div className={s.invite}>
          <p className={s.kicker}>
            {home ? "Reflect" : "Your year in six chapters"}
          </p>
          <Heading>
            Rewind <em>2026</em>
          </Heading>
          {home ? (
            <p>
              Find the photo you sent to everyone this year. What was happening
              just outside the frame? Start your scrapbook there.
            </p>
          ) : (
            <>
              <p>
                What’s the story behind a photo you kept sending to people this
                year?
              </p>
              <p>
                Start with a picture or a few words. Skip any page and come back
                to it later.
              </p>
            </>
          )}
          <div className="actions">
            <Link className="btn" prefetch={false} href={book}>
              {started ? "Resume my book" : "Turn the first page"}{" "}
              <ArrowRight aria-hidden />
            </Link>
            {hasRecap && (
              <Link className="under" href={book + "/#recap"}>
                See my recap
              </Link>
            )}
          </div>
          {!home && (
            <small>
              <Bookmark size={15} aria-hidden />{" "}
              {started
                ? "Your place is kept in this browser."
                : "You can save your place in this browser."}
            </small>
          )}
        </div>
      </div>
      <div className={s.keepsakes}>
        <span className={s.kicker}>Elsewhere in the album</span>
        {[
          activities.museum,
          activities.thanks,
          activities.leave,
          ...(hasJournal ? [activities.journal] : []),
        ].map((a) => (
          <Link
            id={a === activities.leave ? "leave-behind" : undefined}
            prefetch={false}
            href={a.href}
            key={a.href}
          >
            {a.label}
            <ArrowRight size={17} aria-hidden />
          </Link>
        ))}
      </div>
    </div>
  );
}
